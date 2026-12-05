use serde::{Deserialize, Serialize};
use std::time::Duration;

const GITHUB_LATEST_RELEASE_URL: &str =
    "https://api.github.com/repos/xcy960815/typora/releases/latest";
const GITHUB_RELEASES_PAGE_URL: &str = "https://github.com/xcy960815/typora/releases";

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub release_url: String,
    pub download_url: String,
    pub notes: String,
    pub published_at: String,
}

#[derive(Deserialize)]
struct GitHubRelease {
    tag_name: String,
    html_url: String,
    #[serde(default)]
    body: String,
    #[serde(default)]
    published_at: String,
    #[serde(default)]
    assets: Vec<GitHubAsset>,
}

#[derive(Deserialize)]
struct GitHubAsset {
    name: String,
    browser_download_url: String,
}

fn parse_semver(raw: &str) -> Option<(u64, u64, u64, bool)> {
    let stripped = raw.trim_start_matches(['v', 'V']);
    let no_build = stripped.split_once('+').map_or(stripped, |(core, _)| core);
    let (core, is_pre) = match no_build.split_once('-') {
        Some((core, _)) => (core, true),
        None => (no_build, false),
    };
    let mut parts = core.split('.');
    let major = parts.next()?.parse().ok()?;
    let minor = parts.next()?.parse().ok()?;
    let patch = match parts.next() {
        Some(part) => part.parse().ok()?,
        None => 0,
    };
    if parts.next().is_some() {
        return None;
    }
    Some((major, minor, patch, is_pre))
}

pub fn is_newer_version(current: &str, latest: &str) -> bool {
    match (parse_semver(current), parse_semver(latest)) {
        (Some((c_maj, c_min, c_pat, c_pre)), Some((l_maj, l_min, l_pat, l_pre))) => {
            (l_maj, l_min, l_pat) > (c_maj, c_min, c_pat)
                || ((l_maj, l_min, l_pat) == (c_maj, c_min, c_pat) && c_pre && !l_pre)
        }
        _ => false,
    }
}

fn pick_download_url(assets: &[GitHubAsset], html_url: &str, os: &str, arch: &str) -> String {
    let asset = match os {
        "macos" => assets
            .iter()
            .find(|a| {
                let name = a.name.to_ascii_lowercase();
                name.ends_with(".dmg")
                    && match arch {
                        "aarch64" => name.contains("aarch64") || name.contains("arm64"),
                        "x86_64" => name.contains("x64") || name.contains("x86_64"),
                        _ => false,
                    }
            })
            .or_else(|| {
                assets
                    .iter()
                    .find(|a| a.name.to_ascii_lowercase().ends_with(".dmg"))
            }),
        "windows" => assets
            .iter()
            .find(|a| a.name.to_ascii_lowercase().ends_with(".exe"))
            .or_else(|| {
                assets
                    .iter()
                    .find(|a| a.name.to_ascii_lowercase().ends_with(".msi"))
            }),
        "linux" => assets
            .iter()
            .find(|a| a.name.to_ascii_lowercase().ends_with(".appimage"))
            .or_else(|| {
                assets
                    .iter()
                    .find(|a| a.name.to_ascii_lowercase().ends_with(".deb"))
            })
            .or_else(|| {
                assets
                    .iter()
                    .find(|a| a.name.to_ascii_lowercase().ends_with(".rpm"))
            }),
        _ => None,
    };
    asset
        .map(|a| a.browser_download_url.clone())
        .unwrap_or_else(|| html_url.to_string())
}

#[tauri::command]
pub async fn check_github_update(
    app: tauri::AppHandle,
    token: Option<String>,
) -> Result<UpdateCheckResult, String> {
    let current_version = app.package_info().version.to_string();
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(12))
        .user_agent(format!("Typora/{current_version}"))
        .build()
        .map_err(|e| e.to_string())?;
    let mut req = client
        .get(GITHUB_LATEST_RELEASE_URL)
        .header("Accept", "application/vnd.github+json");
    if let Some(tok) = token.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        req = req.bearer_auth(tok);
    }
    let resp = req.send().await.map_err(|e| e.to_string())?;
    if resp.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(UpdateCheckResult {
            current_version: current_version.clone(),
            latest_version: current_version,
            has_update: false,
            release_url: GITHUB_RELEASES_PAGE_URL.to_string(),
            download_url: GITHUB_RELEASES_PAGE_URL.to_string(),
            notes: String::new(),
            published_at: String::new(),
        });
    }
    if !resp.status().is_success() {
        return Err(format!("GitHub API HTTP {}", resp.status().as_u16()));
    }
    let text = resp.text().await.map_err(|e| e.to_string())?;
    let release = serde_json::from_str::<GitHubRelease>(&text).map_err(|e| e.to_string())?;
    let latest_version = release.tag_name.trim_start_matches(['v', 'V']).to_string();
    let has_update = is_newer_version(&current_version, &latest_version);
    let download_url = pick_download_url(
        &release.assets,
        &release.html_url,
        std::env::consts::OS,
        std::env::consts::ARCH,
    );
    Ok(UpdateCheckResult {
        current_version,
        latest_version,
        has_update,
        release_url: release.html_url,
        download_url,
        notes: release.body,
        published_at: release.published_at,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn asset(name: &str, url: &str) -> GitHubAsset {
        GitHubAsset {
            name: name.to_string(),
            browser_download_url: url.to_string(),
        }
    }

    #[test]
    fn is_newer_version_compares_semver() {
        assert!(is_newer_version("1.0.0", "2.0.0"));
        assert!(is_newer_version("1.0.0", "1.1.0"));
        assert!(is_newer_version("1.0.0", "1.0.1"));
        assert!(!is_newer_version("1.0.0", "1.0.0"));
        assert!(!is_newer_version("1.1.0", "1.0.0"));
        assert!(is_newer_version("v0.1.0", "v0.2.0"));
        assert!(is_newer_version("1.0.0-beta", "1.0.0"));
        assert!(!is_newer_version("abc", "1.0.0"));
        assert!(!is_newer_version("1.0.0", "1.0.x"));
    }

    #[test]
    fn pick_download_url_by_os_arch() {
        let html = "https://github.com/xcy960815/typora/releases/tag/v1.0.0";
        let macos = [
            asset("Typora.dmg", "https://example.com/generic.dmg"),
            asset("Typora_arm64.dmg", "https://example.com/arm.dmg"),
            asset("Typora_x86_64.dmg", "https://example.com/intel.dmg"),
        ];
        assert_eq!(
            pick_download_url(&macos, html, "macos", "aarch64"),
            "https://example.com/arm.dmg"
        );
        assert_eq!(
            pick_download_url(&macos, html, "macos", "x86_64"),
            "https://example.com/intel.dmg"
        );

        let windows = [
            asset("Typora.msi", "https://example.com/app.msi"),
            asset("Typora.exe", "https://example.com/app.exe"),
        ];
        assert_eq!(
            pick_download_url(&windows, html, "windows", "x86_64"),
            "https://example.com/app.exe"
        );
        assert_eq!(
            pick_download_url(&windows[..1], html, "windows", "x86_64"),
            "https://example.com/app.msi"
        );

        let linux = [
            asset("Typora.deb", "https://example.com/app.deb"),
            asset("Typora.AppImage", "https://example.com/app.AppImage"),
        ];
        assert_eq!(
            pick_download_url(&linux, html, "linux", "x86_64"),
            "https://example.com/app.AppImage"
        );
        assert_eq!(
            pick_download_url(&linux[..1], html, "linux", "x86_64"),
            "https://example.com/app.deb"
        );

        assert_eq!(pick_download_url(&[], html, "linux", "x86_64"), html);
    }
}
