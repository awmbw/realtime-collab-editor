import { exampleSetup } from 'prosemirror-example-setup';
import 'prosemirror-menu/style/menu.css';
import { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { schema } from 'prosemirror-schema-basic';
import { ySyncPlugin, yCursorPlugin, yUndoPlugin } from 'y-prosemirror';
import 'prosemirror-view/style/prosemirror.css'; // Basic ProseMirror styles

export default function Editor() {
  const editorRef = useRef(null);
  const [ping, setPing] = useState(0);

  useEffect(() => {
    // 1. Initialize the local Yjs CRDT Document
    const ydoc = new Y.Doc();

    // 2. Connect to our WebSocket server
    const provider = new HocuspocusProvider({
      url: 'ws://127.0.0.1:1234',
      name: 'collab-document', // The room name
      document: ydoc,
    });

    // --- TELEMETRY PIPELINE ---

    // 1. Listen for the bounced ping from our backend
    provider.on('stateless', ({ payload }) => {
      const data = JSON.parse(payload);
      if (data.type === 'ping') {
        const latency = Date.now() - data.time;
        setPing(latency); // Update React UI with the calculated RTT
      }
    });

    // 2. Send a ping every 2 seconds
    const pingInterval = setInterval(() => {
      if (provider.status === 'connected') {
        provider.sendStateless(JSON.stringify({ type: 'ping', time: Date.now() }));
      }
    }, 2000);

    // 3. Define the specific "type" of data we are syncing (an XML Fragment for rich text)
    const type = ydoc.getXmlFragment('prosemirror');

    // 4. Initialize the ProseMirror Editor State with Yjs Plugins
    const state = EditorState.create({
      schema,
      plugins: [
        ySyncPlugin(type),
        yCursorPlugin(provider.awareness),
        yUndoPlugin(),
        ...exampleSetup({ schema })
      ],
    });

    // 5. Mount the Editor to the screen (DOM)
    const view = new EditorView(editorRef.current, {
      state,
    });

    // Cleanup when component unmounts
    return () => {
      clearInterval(pingInterval);
      view.destroy();
      provider.destroy();
      ydoc.destroy();
    };
  }, []);

  return (
    <div className="editor-container">
      <div className="editor-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Antigravity Docs</h2>
        
        {/* PREMIUM PING INDICATOR */}
        <div className="ping-indicator">
          <span className={`ping-dot ${ping < 50 ? 'good' : ping < 150 ? 'okay' : 'bad'}`}></span>
          <span>{ping}ms</span>
        </div>
        
      </div>
      <div ref={editorRef} className="editor-canvas" />
    </div>
  );

}
