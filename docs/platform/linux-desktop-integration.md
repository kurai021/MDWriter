# Linux desktop integration

MDWriter registers `.md` and `.markdown` as Markdown document types when installed from a Tauri Linux package.

## Command line

Open one or more documents in MDWriter:

```sh
mdwriter README.md
mdwriter notes/today.md notes/ideas.markdown
```

Relative paths are resolved from the current working directory. If MDWriter is already running, the files are forwarded to the existing window and opened in tabs.

## File manager

After installing the Debian package or AppImage integration, use the desktop environment's **Open With** action for Markdown files. MDWriter is registered as an editor for `.md` and `.markdown`; it does not claim generic `.txt` files.

## Drag and drop

Drop one or more Markdown files onto the MDWriter window. Unsupported file types are ignored. Files already open are activated instead of duplicated.

## Notes

The CLI and desktop file association are provided by the native Tauri Linux bundle. The `mdwriter` command is available when the package's application launcher is installed and its binary directory is on `PATH`. AppImage users may need to add an executable wrapper to a directory on `PATH` if they want the CLI command.
