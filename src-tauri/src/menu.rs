use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, Runtime};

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

pub fn build_menu<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> tauri::Result<Menu<R>> {
    let menu = Menu::new(app)?;

    #[cfg(target_os = "macos")]
    {
        let app_submenu = Submenu::new(app, "App", true)?;
        app_submenu.append(&PredefinedMenuItem::about(app, None, None)?)?;
        app_submenu.append(&PredefinedMenuItem::separator(app)?)?;
        app_submenu.append(&PredefinedMenuItem::quit(app, None)?)?;
        menu.append(&app_submenu)?;
    }

    let file = Submenu::new(app, "File", true)?;
    add_items(
        &file,
        app,
        &[
            ("file:new", "New", Some("CmdOrCtrl+N")),
            ("file:open", "Open...", Some("CmdOrCtrl+O")),
            ("file:open-folder", "Open Folder...", Some("CmdOrCtrl+Shift+O")),
            ("file:quick-open", "Open Quickly...", Some("CmdOrCtrl+P")),
        ],
    )?;
    file.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &file,
        app,
        &[
            ("file:save", "Save", Some("CmdOrCtrl+S")),
            ("file:save-as", "Save As...", Some("CmdOrCtrl+Shift+S")),
        ],
    )?;
    menu.append(&file)?;

    let edit = Submenu::new(app, "Edit", true)?;
    add_items(
        &edit,
        app,
        &[
            ("edit:undo", "Undo", Some("CmdOrCtrl+Z")),
            ("edit:redo", "Redo", Some("CmdOrCtrl+Shift+Z")),
        ],
    )?;
    edit.append(&PredefinedMenuItem::separator(app)?)?;
    edit.append(&PredefinedMenuItem::cut(app, None)?)?;
    edit.append(&PredefinedMenuItem::copy(app, None)?)?;
    edit.append(&PredefinedMenuItem::paste(app, None)?)?;
    edit.append(&PredefinedMenuItem::select_all(app, None)?)?;
    edit.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &edit,
        app,
        &[
            ("edit:find", "Find...", Some("CmdOrCtrl+F")),
            (
                "edit:find-replace",
                "Find and Replace...",
                Some("CmdOrCtrl+Alt+F"),
            ),
        ],
    )?;
    menu.append(&edit)?;

    let paragraph = Submenu::new(app, "Paragraph", true)?;
    add_items(
        &paragraph,
        app,
        &[
            ("para:h1", "Heading 1", Some("CmdOrCtrl+1")),
            ("para:h2", "Heading 2", Some("CmdOrCtrl+2")),
            ("para:h3", "Heading 3", Some("CmdOrCtrl+3")),
            ("para:h4", "Heading 4", Some("CmdOrCtrl+4")),
            ("para:h5", "Heading 5", Some("CmdOrCtrl+5")),
            ("para:h6", "Heading 6", Some("CmdOrCtrl+6")),
            ("para:paragraph", "Paragraph", Some("CmdOrCtrl+0")),
            ("para:heading-up", "Increase Heading Level", Some("CmdOrCtrl+=")),
            (
                "para:heading-down",
                "Decrease Heading Level",
                Some("CmdOrCtrl+-"),
            ),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[
            ("para:table", "Table", Some("CmdOrCtrl+Alt+T")),
            ("para:code-block", "Code Fences", Some("CmdOrCtrl+Alt+C")),
            ("para:blockquote", "Quote", Some("CmdOrCtrl+Alt+Q")),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[
            ("para:ordered-list", "Ordered List", Some("CmdOrCtrl+Alt+O")),
            (
                "para:bullet-list",
                "Unordered List",
                Some("CmdOrCtrl+Alt+U"),
            ),
            ("para:task-list", "Task List", Some("CmdOrCtrl+Alt+X")),
        ],
    )?;
    paragraph.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &paragraph,
        app,
        &[("para:hr", "Horizontal Line", None)],
    )?;
    menu.append(&paragraph)?;

    let format = Submenu::new(app, "Format", true)?;
    add_items(
        &format,
        app,
        &[
            ("fmt:strong", "Strong", Some("CmdOrCtrl+B")),
            ("fmt:em", "Emphasis", Some("CmdOrCtrl+I")),
            ("fmt:underline", "Underline", Some("CmdOrCtrl+U")),
            ("fmt:code", "Code", Some("CmdOrCtrl+`")),
            ("fmt:strike", "Strike", Some("CmdOrCtrl+Shift+X")),
            ("fmt:highlight", "Highlight", None),
        ],
    )?;
    format.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &format,
        app,
        &[
            ("fmt:link", "Hyperlink", Some("CmdOrCtrl+K")),
            ("fmt:image", "Image", None),
        ],
    )?;
    format.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &format,
        app,
        &[("fmt:clear", "Clear Format", Some("CmdOrCtrl+\\"))],
    )?;
    menu.append(&format)?;

    let view = Submenu::new(app, "View", true)?;
    add_items(
        &view,
        app,
        &[
            (
                "view:toggle-sidebar",
                "Toggle Sidebar",
                Some("CmdOrCtrl+Shift+L"),
            ),
            ("view:outline", "Outline", None),
            ("view:files", "File Tree", None),
            ("view:search", "Search", Some("CmdOrCtrl+Shift+F")),
        ],
    )?;
    view.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &view,
        app,
        &[
            ("view:source-mode", "Source Code Mode", Some("CmdOrCtrl+/")),
            ("view:focus-mode", "Focus Mode", Some("F8")),
            ("view:typewriter-mode", "Typewriter Mode", Some("F9")),
        ],
    )?;
    view.append(&PredefinedMenuItem::separator(app)?)?;
    add_items(
        &view,
        app,
        &[
            ("view:zoom-reset", "Actual Size", Some("CmdOrCtrl+Shift+0")),
            ("view:zoom-in", "Zoom In", Some("CmdOrCtrl+Shift+=")),
            ("view:zoom-out", "Zoom Out", Some("CmdOrCtrl+Shift+-")),
        ],
    )?;
    menu.append(&view)?;

    let themes = Submenu::new(app, "Themes", true)?;
    add_items(
        &themes,
        app,
        &[
            ("theme:github", "GitHub", None),
            ("theme:night", "Night", None),
        ],
    )?;
    menu.append(&themes)?;

    Ok(menu)
}

pub fn handle_menu_event<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    event: tauri::menu::MenuEvent,
) {
    let _ = app.emit("menu-action", event.id().as_ref());
}
