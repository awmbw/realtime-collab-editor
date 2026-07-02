# Development Hurdles

This document tracks the technical challenges, bugs, and architectural roadblocks faced during the development of Project 3, and how they were resolved.

## Hurdles Log

### Hurdle 1: `y-websocket` v3 Removed `setupWSConnection`
**Problem:** When starting the backend server, we got a crash: `Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './bin/utils' is not defined...`
**Cause:** We installed `y-websocket` version 3.0.0, which was recently released and fundamentally changed its architecture. It completely removed the built-in server utility (`setupWSConnection`) from the package to focus purely on the client side.
**Solution:** Instead of hacking together a manual WebSocket server, we will pivot to an industry-standard, production-ready Yjs backend framework called **Hocuspocus**. This is actually a massive upgrade for our project, as Hocuspocus makes advanced features like Webhooks and database persistence (e.g., Redis) much easier to scale—perfect for Big Tech standards!

### Hurdle 2: Hocuspocus `Server.configure` TypeError
**Problem:** We got `TypeError: Server.configure is not a function` when starting the Hocuspocus server.
**Cause:** We hit another API version mismatch! In older versions of Hocuspocus, `Server.configure()` was the standard way to start a server. In modern versions (v4+), the architecture shifted to standard JavaScript object-oriented instantiation, requiring the `new` keyword.
**Solution:** We need to change `Server.configure(...)` to `new Server(...)`.

### Hurdle 3: ProseMirror Cannot Accept Input
**Problem:** We rendered the ProseMirror editor, but we couldn't type anything into it!
**Cause:** Unlike a basic `<textarea>` which works out of the box, ProseMirror is an extremely low-level toolkit. By default, it has absolutely no idea what the "Enter" key or "Backspace" key should do, or how to handle basic text input rules. It requires us to explicitly map keyboard events to document transformations.
**Solution:** We need to install `prosemirror-example-setup` and add its default plugins to our editor state so it understands standard keyboard inputs.

### Hurdle 4: Hocuspocus `onConnect` Undefined Property
**Problem:** The backend crashed with `Cannot read properties of undefined (reading 'identifier')` when a client connected.
**Cause:** The Hocuspocus API changed its `data` object structure in v4. `data.connection.identifier` no longer exists by default (it is usually injected later by an authentication extension).
**Solution:** We simplified the logging to output `data.documentName` instead.

### Hurdle 5: ProseMirror Menu CSS Missing
**Problem:** The editor's formatting menu (Bold, Italics, etc.) looked squished, vertical, and broken.
**Cause:** We imported the `exampleSetup` plugin to create the menu HTML, but we forgot to import its corresponding CSS file! The browser rendered the raw HTML buttons without any styling.
**Solution:** We need to import `prosemirror-menu/style/menu.css` in our Editor component.

### Hurdle 6: No GitHub Remote Repository
**Problem:** `git push origin master` failed with `fatal: 'origin' does not appear to be a git repository`.
**Cause:** We initialized a local Git repository with `git init`, but never created a remote repository on GitHub or linked it. Git has no idea where to push the code.
**Solution:** Create a new repository on GitHub.com, then add it as a remote using `git remote add origin <url>`.
