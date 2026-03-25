# PowerShell script to deploy to GitHub
Set-Location "c:\Users\Ali\Desktop\pharmacy"

# Initialize git repository
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit for pharmacy management system"

Write-Host "Repository initialized and committed locally."
Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Go to https://github.com and create a new repository named 'pharmacy'"
Write-Host "2. Copy the repository URL (e.g., https://github.com/yourusername/pharmacy.git)"
Write-Host "3. Run the following commands in PowerShell:"
Write-Host "   git remote add origin YOUR_REPOSITORY_URL"
Write-Host "   git push -u origin main"
Write-Host ""
Write-Host "After pushing, enable GitHub Pages in repository Settings > Pages > Source: GitHub Actions"