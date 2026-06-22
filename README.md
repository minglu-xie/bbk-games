# BBK Games Web

This is a static GitHub Pages edition of the locally playable BBK games.

## Publish

1. Create an empty GitHub repository.
2. In this folder, replace the upstream remote and push the publishing branch:

   ```sh
   git remote remove origin
   git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
   git push -u origin codex/github-pages-mobile
   ```

3. In GitHub repository settings, open **Pages** and select **GitHub Actions** as the source.
4. The workflow deploys the site after each push to `main`.

You can rename the branch to `main` later; the workflow supports both names.

The games work as static files. No server-side code, database, or build command is required.

## Mobile

The games keep their touch controls. The web edition adds iPhone safe-area handling and tighter landscape controls so iPhone 14 Pro Max works in both portrait and landscape. On phones, `Map` and `LIB` remain available as a compact shortcut group; `LIB` accepts compatible files up to 1 MB and offers an `原版` button after a local game has been loaded.

## Notes

The original game assets and engine are retained from the upstream project. Before publishing publicly, confirm that you have the necessary rights to distribute the included game data and artwork.
