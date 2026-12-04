mod commands;
mod menu;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .menu(|app| menu::build_menu(app, "zh-CN", &[], &[]))
        .on_menu_event(menu::handle_menu_event)
        .invoke_handler(tauri::generate_handler![
            commands::read_text_file,
            commands::write_text_file,
            commands::list_directory_tree,
            commands::create_file,
            commands::create_directory,
            commands::rename_path,
            commands::delete_path,
            commands::search_workspace,
            commands::save_image_asset,
            commands::copy_image_asset,
            commands::get_file_mtime,
            commands::create_new_window,
            menu::sync_menu,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
