use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use tauri::path::BaseDirectory;
use tauri::{Emitter, Manager};

use tauri_plugin_fs::FsExt;

#[derive(Default)]
struct InitialFiles(Mutex<Vec<String>>);

#[derive(Clone, Default)]
struct SpellcheckState(Arc<Mutex<HashMap<String, Arc<spellbook::Dictionary>>>>);

#[tauri::command]
async fn spellcheck_words(
    app: tauri::AppHandle,
    state: tauri::State<'_, SpellcheckState>,
    words: Vec<String>,
    language: String,
) -> Result<Vec<bool>, String> {
    if language != "en" && language != "es" {
        return Err(format!("Unsupported spellcheck language: {language}"));
    }

    let dictionary_name = match language.as_str() {
        "en" => "en_GB-large",
        "es" => "es",
        _ => unreachable!("language was validated above"),
    };
    let aff_path = app
        .path()
        .resolve(
            format!("spellcheck/{dictionary_name}.aff"),
            BaseDirectory::Resource,
        )
        .map_err(|error| error.to_string())?;
    let dic_path = app
        .path()
        .resolve(
            format!("spellcheck/{dictionary_name}.dic"),
            BaseDirectory::Resource,
        )
        .map_err(|error| error.to_string())?;
    let dictionaries = state.0.clone();

    tauri::async_runtime::spawn_blocking(move || {
        let dictionary = {
            let mut cache = dictionaries
                .lock()
                .map_err(|_| "Spellcheck dictionary cache is poisoned".to_string())?;

            if let Some(dictionary) = cache.get(&language) {
                Arc::clone(dictionary)
            } else {
                let aff = std::fs::read_to_string(&aff_path)
                    .map_err(|error| format!("Could not read {}: {error}", aff_path.display()))?;
                let dic = std::fs::read_to_string(&dic_path)
                    .map_err(|error| format!("Could not read {}: {error}", dic_path.display()))?;
                let dictionary =
                    Arc::new(spellbook::Dictionary::new(&aff, &dic).map_err(|error| {
                        format!("Could not parse {language} dictionary: {error:?}")
                    })?);
                cache.insert(language.clone(), Arc::clone(&dictionary));
                dictionary
            }
        };

        Ok(words.iter().map(|word| dictionary.check(word)).collect())
    })
    .await
    .map_err(|error| error.to_string())?
}

fn markdown_paths(args: impl IntoIterator<Item = String>, cwd: &Path) -> Vec<String> {
    args.into_iter()
        .filter_map(|arg| {
            if arg.starts_with('-') {
                return None;
            }
            let candidate = PathBuf::from(arg);
            let path = if candidate.is_absolute() {
                candidate
            } else {
                cwd.join(candidate)
            };
            let extension = path.extension()?.to_str()?.to_ascii_lowercase();
            if extension != "md" && extension != "markdown" {
                return None;
            }
            path.is_file().then(|| path.to_string_lossy().into_owned())
        })
        .collect()
}

#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[tauri::command]
fn take_initial_files(files: tauri::State<'_, InitialFiles>) -> Vec<String> {
    std::mem::take(&mut *files.0.lock().expect("initial file queue poisoned"))
}

#[tauri::command]
fn allow_opened_document(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let document = std::fs::canonicalize(&path).map_err(|error| error.to_string())?;
    if !document.is_file() {
        return Err("The selected path is not a file".into());
    }
    let directory = document
        .parent()
        .ok_or_else(|| "Document path has no parent directory".to_string())?;
    app.fs_scope()
        .allow_directory(directory, false)
        .map_err(|error| error.to_string())
}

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
    fn bundled_spanish_dictionary_loads_and_checks_words() {
        let aff = include_str!("../resources/spellcheck/es.aff");
        let dic = include_str!("../resources/spellcheck/es.dic");
        let dictionary =
            spellbook::Dictionary::new(aff, dic).expect("bundled RLA-ES dictionary should parse");

        assert!(dictionary.check("casa"));
        assert!(dictionary.check("Panamá"));
        assert!(!dictionary.check("casaaa"));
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
        .setup(|app| {
            let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
            let args = markdown_paths(std::env::args().skip(1), &cwd);
            app.manage(InitialFiles(Mutex::new(args)));
            app.manage(SpellcheckState::default());
            Ok(())
        })
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            let paths = markdown_paths(argv.into_iter().skip(1), Path::new(&cwd));
            if !paths.is_empty() {
                let _ = app.emit("mdwriter://open-files", paths);
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
        }))
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::DragDrop(tauri::DragDropEvent::Drop { paths, .. }) = event {
                let paths = paths
                    .iter()
                    .filter_map(|path| path.to_str())
                    .map(str::to_owned)
                    .collect::<Vec<_>>();
                if !paths.is_empty() {
                    let _ = window.emit("mdwriter://open-files", paths);
                }
            }
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            move_to_trash,
            allow_document_directory,
            allow_document_asset,
            allow_opened_document,
            take_initial_files,
            spellcheck_words,
            exit_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running HANJI");
}
