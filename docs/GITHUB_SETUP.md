# Put this project on GitHub

The ZIP is a complete source project. It does not create a repository in your account automatically.

## Upload through GitHub

1. Extract the ZIP. Open the `team3-marketing-evidence` folder.
2. Sign in to GitHub and create a repository, for example `spend-and-pray-kpi-trends`.
3. Choose your preferred repository visibility. Leave the automatic README, license and .gitignore options empty because the package already contains project files.
4. Use **Add file → Upload files**, or the upload link in the empty repository.
5. Upload the extracted folder’s **contents**, keeping all subfolders. Do not upload only the ZIP and do not add an extra wrapper folder.
6. Check that `package.json`, `render.yaml`, `README.md` and `dist/` appear at the repository root. The application’s JavaScript and CSS stay inside `dist/`.
7. Commit the files with an accurate message, such as `Add owner KPI trend charts and Render configuration`.
8. Follow [RENDER_DEPLOY.md](RENDER_DEPLOY.md).

If the website uploader cannot include hidden folders, you can use GitHub Desktop to add the whole folder. `.github/workflows/check.yml` runs automated checks; it is optional for Render hosting. The `.gitignore` avoids common local and secret files. The included code contains no account passwords or API credentials.

## Using Git from the extracted folder

Create an empty repository in your GitHub account, then run these commands using the actual repository URL:

```sh
git init
git add .
git commit -m "Add owner KPI trend charts and Render configuration"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

`YOUR_GITHUB_REPOSITORY_URL` is a placeholder to replace with your own repository’s URL. Use your normal GitHub authentication. Do not put passwords into commands or source files.

## Share the right links

- The **Render URL** opens the working application.
- The **GitHub repository URL** shows its source, datasets, tests and documentation.

Keep the AI assistance statement and explain the work your team actually reviewed and completed. Commit future changes when you make them.

Official GitHub guidance: [Create a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository) and [Add files](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).
