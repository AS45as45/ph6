<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/87cbf0ef-be91-4b7c-9a89-4f217a4bb295

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to GitHub

### Option 1: Using PowerShell Script (Recommended)
1. Right-click on `deploy.ps1` and select "Run with PowerShell"
2. Follow the on-screen instructions

### Option 2: Manual Commands
If the script doesn't work, run these commands in Command Prompt or PowerShell:

```bash
cd "c:\Users\Ali\Desktop\pharmacy"
git init
git add .
git commit -m "Initial commit for pharmacy management system"
```

Then:
1. Create a new repository on GitHub named 'pharmacy'
2. Copy the repository URL
3. Run:

```bash
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

## Deploy to GitHub Pages

The repository includes GitHub Actions workflow for automatic deployment to GitHub Pages on push to main branch.

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. Go to repository Settings > Pages.
3. Set source to "GitHub Actions".
4. The workflow will automatically build and deploy on push to main branch.
