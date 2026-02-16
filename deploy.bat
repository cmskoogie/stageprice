@echo off
echo ================================
echo   StagePrice - Deploy to Vercel
echo ================================
echo.

cd /d "%~dp0"

set /p MSG="Commit message (or press Enter for default): "
if "%MSG%"=="" set MSG=Update StagePrice app

echo.
echo Adding files...
git add .

echo Committing...
git commit -m "%MSG%"

echo Pushing to GitHub...
git push

echo.
echo ================================
echo   Done! Vercel will auto-deploy
echo   in about 60 seconds.
echo ================================
echo.
pause
