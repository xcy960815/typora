use regex::RegexBuilder;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Read;
use std::path::Path;
use std::time::UNIX_EPOCH;
use walkdir::WalkDir;

const SUPPORTED_EXTENSIONS: &[&str] = &[
    "md", "markdown", "mmd", "mdown", "mkd", "mdwn", "mdtxt", "mdtext", "rmarkdown", "rmd", "apib",
    "qmd", "mdx", "txt", "text",
];
const IGNORED_DIRS: &[&str] = &[
    ".git", "node_modules", "target", ".DS_Store", "dist", ".idea", ".vscode",
];
const MAX_TREE_DEPTH: usize = 10;
const MAX_SEARCH_FILE_BYTES: u64 = 2 * 1024 * 1024;
const MAX_SEARCH_MATCHES: usize = 500;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub modified_ms: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub excerpt: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub children: Option<Vec<FileEntry>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSearchMatch {
    pub line: usize,
    pub column: usize,
    pub line_text: String,
    pub match_text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSearchResult {
    pub path: String,
    pub name: String,
    pub matches: Vec<WorkspaceSearchMatch>,
}

#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

fn ensure_parent(path: &Path) -> Result<(), String> {
    if let Some(parent) = path.parent().filter(|p| !p.as_os_str().is_empty()) {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
    let path = Path::new(&path);
    ensure_parent(path)?;
    fs::write(path, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_directory_tree(root: String) -> Result<Vec<FileEntry>, String> {
    let root = Path::new(&root);
    if !root.is_dir() {
        return Err(format!("not a directory: {}", root.display()));
    }
    read_tree(root, 1)
}

#[tauri::command]
pub fn create_file(path: String) -> Result<FileEntry, String> {
    let path = Path::new(&path);
    if path.exists() {
        return Err(format!("already exists: {}", path.display()));
    }
    ensure_parent(path)?;
    fs::write(path, "").map_err(|e| e.to_string())?;
    Ok(new_entry(path, false, None))
}

#[tauri::command]
pub fn create_directory(path: String) -> Result<FileEntry, String> {
    let path = Path::new(&path);
    if path.exists() {
        return Err(format!("already exists: {}", path.display()));
    }
    fs::create_dir_all(path).map_err(|e| e.to_string())?;
    Ok(new_entry(path, true, Some(Vec::new())))
}

#[tauri::command]
pub fn rename_path(old_path: String, new_path: String) -> Result<FileEntry, String> {
    let old_path = Path::new(&old_path);
    let new_path = Path::new(&new_path);
    if !old_path.exists() {
        return Err(format!("not found: {}", old_path.display()));
    }
    if new_path.exists() {
        return Err(format!("already exists: {}", new_path.display()));
    }
    fs::rename(old_path, new_path).map_err(|e| e.to_string())?;
    let is_dir = new_path.is_dir();
    let children = if is_dir { Some(Vec::new()) } else { None };
    Ok(new_entry(new_path, is_dir, children))
}

#[tauri::command]
pub fn delete_path(path: String) -> Result<(), String> {
    let path = Path::new(&path);
    if !path.exists() {
        return Err(format!("not found: {}", path.display()));
    }
    if path.is_dir() {
        fs::remove_dir_all(path).map_err(|e| e.to_string())
    } else {
        fs::remove_file(path).map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub fn search_workspace(
    root: String,
    query: String,
    case_sensitive: bool,
    whole_word: bool,
    use_regex: bool,
) -> Result<Vec<WorkspaceSearchResult>, String> {
    if query.is_empty() {
        return Ok(Vec::new());
    }
    let root = Path::new(&root);
    if !root.is_dir() {
        return Err(format!("not a directory: {}", root.display()));
    }
    let pattern = if use_regex {
        query.clone()
    } else {
        regex::escape(&query)
    };
    let final_pattern = if whole_word {
        format!(r"\b(?:{pattern})\b")
    } else {
        pattern
    };
    let regex = RegexBuilder::new(&final_pattern)
        .case_insensitive(!case_sensitive)
        .build()
        .map_err(|e| e.to_string())?;

    let mut total = 0usize;
    let mut results = Vec::new();
    let walker = WalkDir::new(root)
        .max_depth(MAX_TREE_DEPTH)
        .into_iter()
        .filter_entry(|entry| entry.depth() == 0 || !is_ignored(&entry.file_name().to_string_lossy()));
    for entry in walker {
        let Ok(entry) = entry else { continue };
        if !entry.file_type().is_file() {
            continue;
        }
        let name = entry.file_name().to_string_lossy();
        if !is_supported(&name) {
            continue;
        }
        let path = entry.path();
        let Ok(metadata) = fs::metadata(path) else { continue };
        if metadata.len() > MAX_SEARCH_FILE_BYTES {
            continue;
        }
        let Ok(text) = fs::read_to_string(path) else { continue };
        let mut file_matches = Vec::new();
        for (index, line) in text.lines().enumerate() {
            for mat in regex.find_iter(line) {
                file_matches.push(WorkspaceSearchMatch {
                    line: index + 1,
                    column: line[..mat.start()].chars().count() + 1,
                    line_text: line.to_string(),
                    match_text: mat.as_str().to_string(),
                });
                total += 1;
                if total >= MAX_SEARCH_MATCHES {
                    break;
                }
            }
            if total >= MAX_SEARCH_MATCHES {
                break;
            }
        }
        if !file_matches.is_empty() {
            results.push(WorkspaceSearchResult {
                path: path.to_string_lossy().into_owned(),
                name: name.into_owned(),
                matches: file_matches,
            });
        }
        if total >= MAX_SEARCH_MATCHES {
            break;
        }
    }
    Ok(results)
}

fn is_ignored(name: &str) -> bool {
    name.starts_with('.') || IGNORED_DIRS.contains(&name)
}

fn is_supported(name: &str) -> bool {
    match name.rsplit_once('.') {
        Some((_, ext)) => SUPPORTED_EXTENSIONS.contains(&ext.to_lowercase().as_str()),
        None => false,
    }
}

fn modified_ms(path: &Path) -> u64 {
    fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn strip_md_prefix(line: &str) -> &str {
    let s = line.trim_start();
    if let Some(rest) = s.strip_prefix('#') {
        return rest.trim_start_matches('#').trim_start();
    }
    if let Some(rest) = s.strip_prefix('>') {
        return rest.trim_start();
    }
    for prefix in ["- [ ] ", "- [x] ", "- [X] ", "- ", "* ", "+ "] {
        if let Some(rest) = s.strip_prefix(prefix) {
            return rest.trim_start();
        }
    }
    let digits = s.bytes().take_while(|b| b.is_ascii_digit()).count();
    if digits > 0 && s.as_bytes().get(digits) == Some(&b'.') && s.as_bytes().get(digits + 1) == Some(&b' ') {
        return s[digits + 2..].trim_start();
    }
    s
}

fn read_excerpt(path: &Path) -> Option<String> {
    let file = fs::File::open(path).ok()?;
    let mut buf = Vec::with_capacity(512);
    file.take(512).read_to_end(&mut buf).ok()?;
    let text = String::from_utf8_lossy(&buf);
    let mut lines = Vec::with_capacity(2);
    for raw in text.lines() {
        let cleaned = strip_md_prefix(raw).trim();
        if cleaned.is_empty() || cleaned == "---" {
            continue;
        }
        let truncated: String = cleaned.chars().take(80).collect();
        lines.push(truncated);
        if lines.len() == 2 {
            break;
        }
    }
    if lines.is_empty() {
        None
    } else {
        Some(lines.join("\n"))
    }
}

fn new_entry(path: &Path, is_dir: bool, children: Option<Vec<FileEntry>>) -> FileEntry {
    FileEntry {
        name: path
            .file_name()
            .map_or_else(String::new, |name| name.to_string_lossy().into_owned()),
        path: path.to_string_lossy().into_owned(),
        is_dir,
        modified_ms: modified_ms(path),
        excerpt: if is_dir { None } else { read_excerpt(path) },
        children,
    }
}

fn read_tree(dir: &Path, depth: usize) -> Result<Vec<FileEntry>, String> {
    let mut entries = Vec::new();
    for entry in fs::read_dir(dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_ignored(&name) {
            continue;
        }
        let path = entry.path();
        let metadata = entry.metadata().map_err(|e| e.to_string())?;
        if metadata.is_dir() {
            let children = if depth < MAX_TREE_DEPTH {
                read_tree(&path, depth + 1)?
            } else {
                Vec::new()
            };
            entries.push(new_entry(&path, true, Some(children)));
        } else if metadata.is_file() && is_supported(&name) {
            entries.push(new_entry(&path, false, None));
        }
    }
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(entries)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    fn write(dir: &Path, name: &str, content: &str) {
        fs::write(dir.join(name), content).unwrap();
    }

    #[test]
    fn create_read_write_roundtrip() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("notes").join("a.md");
        let entry = create_file(path.to_string_lossy().into_owned()).unwrap();
        assert_eq!(entry.name, "a.md");
        assert!(!entry.is_dir);
        assert_eq!(entry.children, None);
        assert!(path.exists());
        assert_eq!(
            read_text_file(path.to_string_lossy().into_owned()).unwrap(),
            ""
        );
        write_text_file(
            path.to_string_lossy().into_owned(),
            "# hello\nworld".into(),
        )
        .unwrap();
        assert_eq!(
            read_text_file(path.to_string_lossy().into_owned()).unwrap(),
            "# hello\nworld"
        );
    }

    #[test]
    fn create_file_errors_when_exists() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("a.md");
        write(&dir.path().to_path_buf(), "a.md", "x");
        assert!(create_file(path.to_string_lossy().into_owned()).is_err());
    }

    #[test]
    fn create_directory_returns_entry() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("new_dir");
        let entry = create_directory(path.to_string_lossy().into_owned()).unwrap();
        assert!(entry.is_dir);
        assert_eq!(entry.children, Some(Vec::new()));
        assert!(path.is_dir());
        assert!(create_directory(path.to_string_lossy().into_owned()).is_err());
    }

    #[test]
    fn rename_path_moves_entry() {
        let dir = tempdir().unwrap();
        let old = dir.path().join("old.md");
        let new = dir.path().join("new.md");
        write(&dir.path().to_path_buf(), "old.md", "content");
        let entry = rename_path(
            old.to_string_lossy().into_owned(),
            new.to_string_lossy().into_owned(),
        )
        .unwrap();
        assert_eq!(entry.name, "new.md");
        assert!(!old.exists());
        assert_eq!(
            read_text_file(new.to_string_lossy().into_owned()).unwrap(),
            "content"
        );
    }

    #[test]
    fn rename_path_errors_on_missing_or_existing() {
        let dir = tempdir().unwrap();
        let existing = dir.path().join("existing.md");
        write(&dir.path().to_path_buf(), "existing.md", "x");
        assert!(rename_path(
            dir.path().join("missing.md").to_string_lossy().into_owned(),
            existing.to_string_lossy().into_owned(),
        )
        .is_err());
        assert!(rename_path(
            existing.to_string_lossy().into_owned(),
            existing.to_string_lossy().into_owned(),
        )
        .is_err());
    }

    #[test]
    fn delete_path_removes_file_and_dir() {
        let dir = tempdir().unwrap();
        let file = dir.path().join("a.md");
        let nested = dir.path().join("nested");
        fs::create_dir_all(&nested).unwrap();
        write(&dir.path().to_path_buf(), "a.md", "x");
        write(&nested, "b.md", "x");
        delete_path(file.to_string_lossy().into_owned()).unwrap();
        delete_path(nested.to_string_lossy().into_owned()).unwrap();
        assert!(!file.exists());
        assert!(!nested.exists());
        assert!(delete_path(file.to_string_lossy().into_owned()).is_err());
    }

    #[test]
    fn list_directory_tree_filters_and_sorts() {
        let dir = tempdir().unwrap();
        let root = dir.path();
        fs::create_dir_all(root.join("sub")).unwrap();
        fs::create_dir_all(root.join("node_modules")).unwrap();
        fs::create_dir_all(root.join(".hidden_dir")).unwrap();
        write(root, "b.md", "# Title\n\n- item one\nline two");
        write(root, "a.txt", "a");
        write(root, "c.rs", "c");
        write(root, ".secret.md", "s");
        write(&root.join("sub"), "inner.md", "i");
        write(&root.join("sub"), "skip.log", "x");

        let tree = list_directory_tree(root.to_string_lossy().into_owned()).unwrap();
        assert_eq!(tree.len(), 3);
        assert_eq!(tree[0].name, "sub");
        assert!(tree[0].is_dir);
        assert_eq!(tree[0].excerpt, None);
        let children = tree[0].children.as_ref().unwrap();
        assert_eq!(children.len(), 1);
        assert_eq!(children[0].name, "inner.md");
        assert_eq!(tree[1].name, "a.txt");
        assert_eq!(tree[2].name, "b.md");
        assert_eq!(tree[2].excerpt.as_deref(), Some("Title\nitem one"));
        assert!(tree[1].children.is_none());
        assert!(tree.iter().all(|e| e.name != "c.rs"));
        assert!(tree.iter().all(|e| e.name != ".secret.md"));
        assert!(list_directory_tree(dir.path().join("a.txt").to_string_lossy().into_owned()).is_err());
    }

    #[test]
    fn search_workspace_literal() {
        let dir = tempdir().unwrap();
        let root = dir.path();
        write(root, "a.md", "hello world\nhello again\nbye");
        write(root, "b.txt", "say hello");
        write(root, "c.rs", "hello");

        let results = search_workspace(
            root.to_string_lossy().into_owned(),
            "hello".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert_eq!(results.len(), 2);
        let a = results.iter().find(|r| r.name == "a.md").unwrap();
        assert_eq!(a.matches.len(), 2);
        assert_eq!(a.matches[0].line, 1);
        assert_eq!(a.matches[0].column, 1);
        assert_eq!(a.matches[0].line_text, "hello world");
        assert_eq!(a.matches[0].match_text, "hello");
        assert_eq!(a.matches[1].line, 2);
        let b = results.iter().find(|r| r.name == "b.txt").unwrap();
        assert_eq!(b.matches.len(), 1);
        assert_eq!(b.matches[0].line, 1);
        assert_eq!(b.matches[0].column, 5);
    }

    #[test]
    fn search_workspace_case_sensitivity() {
        let dir = tempdir().unwrap();
        write(dir.path(), "a.md", "Hello hello HELLO");
        let insensitive = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "hello".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert_eq!(insensitive[0].matches.len(), 3);
        let sensitive = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "hello".into(),
            true,
            false,
            false,
        )
        .unwrap();
        assert_eq!(sensitive[0].matches.len(), 1);
        assert_eq!(sensitive[0].matches[0].column, 7);
    }

    #[test]
    fn search_workspace_whole_word() {
        let dir = tempdir().unwrap();
        write(dir.path(), "a.md", "the theater is the thing");
        let whole = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "the".into(),
            false,
            true,
            false,
        )
        .unwrap();
        assert_eq!(whole[0].matches.len(), 2);
        assert_eq!(whole[0].matches[0].column, 1);
        assert_eq!(whole[0].matches[1].column, 16);
        let partial = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "the".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert_eq!(partial[0].matches.len(), 3);
    }

    #[test]
    fn search_workspace_regex() {
        let dir = tempdir().unwrap();
        write(dir.path(), "a.md", "hello hallo hxllo");
        let results = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "h.llo".into(),
            false,
            false,
            true,
        )
        .unwrap();
        assert_eq!(results[0].matches.len(), 3);
        let literal = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "h.llo".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert!(literal.is_empty());
        assert!(search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "(".into(),
            false,
            false,
            true,
        )
        .is_err());
    }

    #[test]
    fn search_workspace_empty_query_and_utf8_column() {
        let dir = tempdir().unwrap();
        write(dir.path(), "a.md", "你好 hello");
        let empty = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert!(empty.is_empty());
        let results = search_workspace(
            dir.path().to_string_lossy().into_owned(),
            "hello".into(),
            false,
            false,
            false,
        )
        .unwrap();
        assert_eq!(results[0].matches[0].column, 4);
        assert!(search_workspace(
            dir.path().join("a.md").to_string_lossy().into_owned(),
            "x".into(),
            false,
            false,
            false,
        )
        .is_err());
    }
}
