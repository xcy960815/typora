use std::path::Path;

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, Manager, Runtime};

fn add_items<R: Runtime>(
    submenu: &Submenu<R>,
    app: &AppHandle<R>,
    items: &[(&str, &str, Option<&str>)],
) -> tauri::Result<()> {
    for (id, text, accelerator) in items {
        let item = MenuItem::with_id(app, id, text, true, *accelerator)?;
        submenu.append(&item)?;
    }
    Ok(())
}

pub fn build_menu<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    locale: &str,
    recent_files: &[String],
    recent_folders: &[String],
) -> tauri::Result<Menu<R>> {
    let zh = locale != "en";
    let menu = Menu::new(app)?;

    #[cfg(target_os = "macos")]
    {
        let app_submenu = Submenu::new(app, "App", true)?;
        app_submenu.append(&PredefinedMenuItem::about(app, None, None)?)?;
        app_submenu.append(&PredefinedMenuItem::separator(app)?)?;
        add_items(
            &app_submenu,
            app,
            &[
                (
                    "app:preferences",
                    if zh { "偏好设置…" } else { "Preferences..." },
                    Some("CmdOrCtrl+,"),
                ),
                (
                    "app:check-update",
                    if zh { "检查更新…" } else { "Check for Updates..." },
                    None,
                ),
            ],
        )?;
        app_submenu.append(&PredefinedMenuItem::separator(app)?)?;
        app_submenu.append(&PredefinedMenuItem::quit(app, None)?)?;
        menu.append(&app_submenu)?;
    }

    let file = Submenu::new(app, if zh { "文件" } else { "File" }, true)?;
    add_items(
        &file,
        app,
        &[
            ("file:new", if zh { "新建" } else { "New" }, Some("CmdOrCtrl+N")),
            (
                "file:new-tab",
                if zh { "新建标签页" } else { "New Tab" },
                Some("CmdOrCtrl+T"),
            ),
            (
                "file:new-window",
                if zh { "新建窗口" } else { "New Window" },
                Some("CmdOrCtrl+Shift+N"),
            ),
            (
                "file:open",
                if zh { "打开…" } else { "Open..." },
                Some("CmdOrCtrl+O"),
            ),
            (
                "file:open-folder",
                if zh { "打开文件夹…" } else { "Open Folder..." },
                Some("CmdOrCtrl+Shift+O"),
            ),
            (
                "file:quick-open",
                if zh { "快速打开…" } else { "Open Quickly..." },
                Some("CmdOrCtrl+P"),
            ),
        ],
    )?;
    let recent = Submenu::new(app, if zh { "打开最近文件" } else { "Open Recent" }, true)?;
    if recent_files.is_empty() && recent_folders.is_empty() {
        recent.append(&MenuItem::with_id(
            app,
            "recent:empty",
            if zh { "空" } else { "No Recent Files" },
            false,
            None::<&str>,
        )?)?;
    } else {
        for (i, path) in recent_files.iter().take(10).enumerate() {
            let name = Path::new(path)
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_else(|| path.clone());
            recent.append(&MenuItem::with_id(
                app,
                format!("recent:file:{i}"),
                name,
                true,
                None::<&str>,
            )?)?;
        }
        if !recent_files.is_empty() && !recent_folders.is_empty() {
            recent.append(&PredefinedMenuItem::separator(app)?)?;
        }
        for (i, path) in recent_folders.iter().take(6).enumerate() {
            let name = Path::new(path)
                .file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_else(|| path.clone());
            recent.append(&MenuItem::with_id(
                app,
                format!("recent:folder:{i}"),
                format!("{name}/"),
                true,
                None::<&str>,
            )?)?;
        }
        recent.append(&PredefinedMenuItem::separator(app)?)?;
        recent.append(&MenuItem::with_id(
            app,
            "recent:clear",
            if zh { "清空历史记录" } else { "Clear Recent" },
            true,
            None::<&str>,
        )?)?;
    }
    file.append(&recent)?;
    file.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &file,
        app,
        &[
            ("file:save", if zh { "保存" } else { "Save" }, Some("CmdOrCtrl+S")),
            (
                "file:save-as",
                if zh { "另存为…" } else { "Save As..." },
                Some("CmdOrCtrl+Shift+S"),
            ),
        ],
    )?;
    let export = Submenu::new(app, if zh { "导出" } else { "Export" }, true)?;
    add_items(
        &export,
        app,
        &[
            ("file:export-html", "HTML…", None),
            ("file:export-pdf", "PDF…", None),
        ],
    )?;
    file.append(&export)?;
    file.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &file,
        app,
        &[
            (
                "webdav:config",
                if zh { "配置 WebDAV…" } else { "Configure WebDAV..." },
                None,
            ),
            (
                "webdav:sync",
                if zh { "立即同步 WebDAV" } else { "Sync WebDAV Now" },
                None,
            ),
        ],
    )?;
    add_items(
        &file,
        app,
        &[(
            "file:close-tab",
            if zh { "关闭标签页" } else { "Close Tab" },
            Some("CmdOrCtrl+W"),
        )],
    )?;
    #[cfg(not(target_os = "macos"))]
    {
        file.append(&PredefinedMenuItem::separator(app)?)?;
        add_items(
            &file,
            app,
            &[(
                "app:preferences",
                if zh { "偏好设置…" } else { "Preferences..." },
                Some("CmdOrCtrl+,"),
            )],
        )?;
    }
    menu.append(&file)?;

    let edit = Submenu::new(app, if zh { "编辑" } else { "Edit" }, true)?;
    add_items(
        &edit,
        app,
        &[
            (
                "edit:undo",
                if zh { "撤销" } else { "Undo" },
                Some("CmdOrCtrl+Z"),
            ),
            (
                "edit:redo",
                if zh { "重做" } else { "Redo" },
                Some("CmdOrCtrl+Shift+Z"),
            ),
        ],
    )?;
    edit.append(&PredefinedMenuItem::separator(app)?)?;
    edit.append(&PredefinedMenuItem::cut(
        app,
        if zh { Some("剪切") } else { None },
    )?)?;
    edit.append(&PredefinedMenuItem::copy(
        app,
        if zh { Some("复制") } else { None },
    )?)?;
    edit.append(&PredefinedMenuItem::paste(
        app,
        if zh { Some("粘贴") } else { None },
    )?)?;
    edit.append(&PredefinedMenuItem::select_all(
        app,
        if zh { Some("全选") } else { None },
    )?)?;
    edit.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &edit,
        app,
        &[
            (
                "edit:find",
                if zh { "查找…" } else { "Find..." },
                Some("CmdOrCtrl+F"),
            ),
            (
                "edit:find-replace",
                if zh { "查找和替换…" } else { "Find and Replace..." },
                Some("CmdOrCtrl+Alt+F"),
            ),
        ],
    )?;
    menu.append(&edit)?;

    let paragraph = Submenu::new(app, if zh { "段落" } else { "Paragraph" }, true)?;
    add_items(
        &paragraph,
        app,
        &[
            (
                "para:h1",
                if zh { "一级标题" } else { "Heading 1" },
                Some("CmdOrCtrl+1"),
            ),
            (
                "para:h2",
                if zh { "二级标题" } else { "Heading 2" },
                Some("CmdOrCtrl+2"),
            ),
            (
                "para:h3",
                if zh { "三级标题" } else { "Heading 3" },
                Some("CmdOrCtrl+3"),
            ),
            (
                "para:h4",
                if zh { "四级标题" } else { "Heading 4" },
                Some("CmdOrCtrl+4"),
            ),
            (
                "para:h5",
                if zh { "五级标题" } else { "Heading 5" },
                Some("CmdOrCtrl+5"),
            ),
            (
                "para:h6",
                if zh { "六级标题" } else { "Heading 6" },
                Some("CmdOrCtrl+6"),
            ),
            (
                "para:paragraph",
                if zh { "段落" } else { "Paragraph" },
                Some("CmdOrCtrl+0"),
            ),
            (
                "para:heading-up",
                if zh { "提升标题级别" } else { "Increase Heading Level" },
                Some("CmdOrCtrl+="),
            ),
            (
                "para:heading-down",
                if zh { "降低标题级别" } else { "Decrease Heading Level" },
                Some("CmdOrCtrl+-"),
            ),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[
            (
                "para:table",
                if zh { "表格" } else { "Table" },
                Some("CmdOrCtrl+Alt+T"),
            ),
            (
                "para:code-block",
                if zh { "代码块" } else { "Code Fences" },
                Some("CmdOrCtrl+Alt+C"),
            ),
            (
                "para:blockquote",
                if zh { "引用" } else { "Quote" },
                Some("CmdOrCtrl+Alt+Q"),
            ),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[
            (
                "para:ordered-list",
                if zh { "有序列表" } else { "Ordered List" },
                Some("CmdOrCtrl+Alt+O"),
            ),
            (
                "para:bullet-list",
                if zh { "无序列表" } else { "Unordered List" },
                Some("CmdOrCtrl+Alt+U"),
            ),
            (
                "para:task-list",
                if zh { "任务列表" } else { "Task List" },
                Some("CmdOrCtrl+Alt+X"),
            ),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[(
            "para:hr",
            if zh { "水平分割线" } else { "Horizontal Line" },
            None,
        )],
    )?;
    menu.append(&paragraph)?;

    let format = Submenu::new(app, if zh { "格式" } else { "Format" }, true)?;
    add_items(
        &format,
        app,
        &[
            (
                "fmt:strong",
                if zh { "加粗" } else { "Strong" },
                Some("CmdOrCtrl+B"),
            ),
            (
                "fmt:em",
                if zh { "斜体" } else { "Emphasis" },
                Some("CmdOrCtrl+I"),
            ),
            (
                "fmt:underline",
                if zh { "下划线" } else { "Underline" },
                Some("CmdOrCtrl+U"),
            ),
            (
                "fmt:code",
                if zh { "代码" } else { "Code" },
                Some("CmdOrCtrl+`"),
            ),
            (
                "fmt:strike",
                if zh { "删除线" } else { "Strike" },
                Some("CmdOrCtrl+Shift+X"),
            ),
            (
                "fmt:highlight",
                if zh { "高亮" } else { "Highlight" },
                None,
            ),
        ],
    )?;
    format.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &format,
        app,
        &[
            (
                "fmt:link",
                if zh { "超链接" } else { "Hyperlink" },
                Some("CmdOrCtrl+K"),
            ),
            ("fmt:image", if zh { "图像" } else { "Image" }, None),
        ],
    )?;
    format.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &format,
        app,
        &[(
            "fmt:clear",
            if zh { "清除样式" } else { "Clear Format" },
            Some("CmdOrCtrl+\\"),
        )],
    )?;
    menu.append(&format)?;

    let view = Submenu::new(app, if zh { "视图" } else { "View" }, true)?;
    add_items(
        &view,
        app,
        &[
            (
                "view:toggle-sidebar",
                if zh { "显示/隐藏侧边栏" } else { "Toggle Sidebar" },
                Some("CmdOrCtrl+Shift+L"),
            ),
            ("view:outline", if zh { "大纲" } else { "Outline" }, None),
            ("view:files", if zh { "文件树" } else { "File Tree" }, None),
            (
                "view:search",
                if zh { "搜索" } else { "Search" },
                Some("CmdOrCtrl+Shift+F"),
            ),
        ],
    )?;
    view.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &view,
        app,
        &[
            (
                "view:source-mode",
                if zh { "源代码模式" } else { "Source Code Mode" },
                Some("CmdOrCtrl+/"),
            ),
            (
                "view:focus-mode",
                if zh { "专注模式" } else { "Focus Mode" },
                Some("F8"),
            ),
            (
                "view:typewriter-mode",
                if zh { "打字机模式" } else { "Typewriter Mode" },
                Some("F9"),
            ),
        ],
    )?;
    view.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &view,
        app,
        &[
            (
                "view:zoom-reset",
                if zh { "实际大小" } else { "Actual Size" },
                Some("CmdOrCtrl+Shift+0"),
            ),
            (
                "view:zoom-in",
                if zh { "放大" } else { "Zoom In" },
                Some("CmdOrCtrl+Shift+="),
            ),
            (
                "view:zoom-out",
                if zh { "缩小" } else { "Zoom Out" },
                Some("CmdOrCtrl+Shift+-"),
            ),
        ],
    )?;
    menu.append(&view)?;

    let themes = Submenu::new(app, if zh { "主题" } else { "Themes" }, true)?;
    add_items(
        &themes,
        app,
        &[
            ("theme:github", "GitHub", None),
            (
                "theme:night",
                if zh { "夜间" } else { "Night" },
                None,
            ),
            (
                "theme:newsprint",
                if zh { "新闻纸" } else { "Newsprint" },
                None,
            ),
            (
                "theme:gothic",
                if zh { "哥特" } else { "Gothic" },
                None,
            ),
            ("theme:pixyll", "Pixyll", None),
            ("theme:whitey", "Whitey", None),
        ],
    )?;
    menu.append(&themes)?;

    let language = Submenu::new(app, if zh { "语言" } else { "Language" }, true)?;
    add_items(
        &language,
        app,
        &[
            ("lang:zh-CN", "简体中文", None),
            ("lang:en", "English", None),
        ],
    )?;
    menu.append(&language)?;

    Ok(menu)
}

#[tauri::command]
pub fn sync_menu(
    app: tauri::AppHandle,
    locale: String,
    recent_files: Vec<String>,
    recent_folders: Vec<String>,
) -> Result<(), String> {
    let menu =
        build_menu(&app, &locale, &recent_files, &recent_folders).map_err(|e| e.to_string())?;
    app.set_menu(menu).map_err(|e| e.to_string())?;
    Ok(())
}

pub fn handle_menu_event<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    event: tauri::menu::MenuEvent,
) {
    if let Some(win) = app
        .webview_windows()
        .into_values()
        .find(|w| w.is_focused().unwrap_or(false))
    {
        let _ = win.emit("menu-action", event.id().as_ref());
    } else {
        let _ = app.emit("menu-action", event.id().as_ref());
    }
}