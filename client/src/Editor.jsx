import { exampleSetup } from 'prosemirror-example-setup';
import 'prosemirror-menu/style/menu.css';
import { useEffect, useRef } from 'react';
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { schema } from 'prosemirror-schema-basic';
import { ySyncPlugin, yCursorPlugin, yUndoPlugin } from 'y-prosemirror';
import 'prosemirror-view/style/prosemirror.css'; // Basic ProseMirror styles

export default function Editor() {
  const editorRef = useRef(null);

  useEffect(() => {
    // 1. Initialize the local Yjs CRDT Document
    const ydoc = new Y.Doc();

    // 2. Connect to our WebSocket server
    const provider = new HocuspocusProvider({
      url: 'ws://127.0.0.1:1234',
      name: 'collab-document', // The room name
      document: ydoc,
    });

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
      view.destroy();
      provider.destroy();
      ydoc.destroy();
    };
  }, []);

  return (
    <div className="editor-container">
      <div className="editor-toolbar">
        <h2>Antigravity Docs</h2>
      </div>
      <div ref={editorRef} className="editor-canvas"></div>
    </div>
  );
}
