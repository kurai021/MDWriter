use std::path::{Path, PathBuf};

use tauri_plugin_fs::FsExt;

#[tauri::command]
fn move_to_trash(app: tauri::AppHandle, path: String) -> Result<(), String> {
    if !app.fs_scope().is_allowed(&path) {
        return Err("Refusing to trash a path outside the granted folders".into());
    }

    trash::delete(&path).map_err(|error| error.to_string())
}

#[tauri::command]
fn allow_document_directory(app: tauri::AppHandle, path: String) -> Result<(), String> {
    if !app.fs_scope().is_allowed(&path) {
        return Err("Refusing to extend access for an ungranted document".into());
    }

    let directory = existing_parent(Path::new(&path))?;
    app.fs_scope()
        .allow_directory(directory, false)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn allow_document_asset(
    app: tauri::AppHandle,
    path: String,
    document_path: String,
) -> Result<(), String> {
    if !app.fs_scope().is_allowed(&document_path) {
        return Err("Refusing to extend access for an ungranted document".into());
    }

    let asset = canonical_asset_within_document(Path::new(&document_path), Path::new(&path))?;
    app.fs_scope()
        .allow_file(asset)
        .map_err(|error| error.to_string())
}

fn existing_parent(path: &Path) -> Result<PathBuf, String> {
    if !path.is_absolute() {
        return Err("Document path must be absolute".into());
    }
    let parent = path
        .parent()
        .ok_or_else(|| "Document path has no parent directory".to_string())?;
    std::fs::canonicalize(parent).map_err(|error| error.to_string())
}

fn canonical_asset_within_document(
    document_path: &Path,
    asset_path: &Path,
) -> Result<PathBuf, String> {
    let document = std::fs::canonicalize(document_path).map_err(|error| error.to_string())?;
    let document_directory = document
        .parent()
        .ok_or_else(|| "Document path has no parent directory".to_string())?;
    let asset = std::fs::canonicalize(asset_path).map_err(|error| error.to_string())?;

    if !asset.starts_with(document_directory) {
        return Err("Refusing to read an asset outside the document folder".into());
    }

    Ok(asset)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temporary_directory(label: &str) -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock")
            .as_nanos();
        let directory =
            std::env::temp_dir().join(format!("mdwriter-{label}-{}-{nonce}", std::process::id()));
        fs::create_dir_all(&directory).expect("temporary directory");
        directory
    }

    #[test]
    fn cli_paths_accept_markdown_extensions_and_resolve_relative_paths() {
        let directory = temporary_directory("cli");
        let markdown = directory.join("notes with spaces.md");
        let alternate = directory.join("draft.markdown");
        let ignored = directory.join("plain.txt");
        fs::write(&markdown, "# Note").expect("markdown file");
        fs::write(&alternate, "# Draft").expect("alternate markdown file");
        fs::write(&ignored, "plain text").expect("text file");

        let paths = markdown_paths(
            [
                "notes with spaces.md".to_string(),
                "draft.markdown".to_string(),
                "plain.txt".to_string(),
                "--version".to_string(),
            ],
            &directory,
        );

        assert_eq!(
            paths,
            vec![
                markdown.to_string_lossy().into_owned(),
                alternate.to_string_lossy().into_owned()
            ]
        );

        fs::remove_dir_all(directory).expect("cleanup");
    }

    #[test]
    fn accepts_assets_inside_the_document_directory() {
        let directory = temporary_directory("inside");
        let document = directory.join("note.md");
        let asset = directory.join("assets/image.png");
        fs::create_dir_all(asset.parent().expect("asset parent")).expect("assets");
        fs::write(&document, "# Note").expect("document");
        fs::write(&asset, [1, 2, 3]).expect("asset");

        let allowed = canonical_asset_within_document(&document, &asset).expect("asset path");
        assert_eq!(allowed, fs::canonicalize(asset).expect("canonical asset"));

        fs::remove_dir_all(directory).expect("cleanup");
    }

    #[test]
    fn rejects_assets_outside_the_document_directory() {
        let directory = temporary_directory("outside");
        let document_directory = directory.join("notes");
        let document = document_directory.join("note.md");
        let asset = directory.join("private/image.png");
        fs::create_dir_all(&document_directory).expect("notes");
        fs::create_dir_all(asset.parent().expect("asset parent")).expect("private");
        fs::write(&document, "# Note").expect("document");
        fs::write(&asset, [1, 2, 3]).expect("asset");

        assert!(
            canonical_asset_within_document(&document, &asset).is_err(),
            "an asset outside the document folder must not be authorized"
        );

        fs::remove_dir_all(directory).expect("cleanup");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            move_to_trash,
            allow_document_directory,
            allow_document_asset
        ])
        .run(tauri::generate_context!())
        .expect("error while running MDWriter");
}
