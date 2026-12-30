@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Python 3.10+ required. & pause & exit /b 1)
where node >nul 2>nul || (echo Node.js 18+ required. & pause & exit /b 1)
echo THE COMPOSING HAND
echo Choose a folder with the matching original music files:
set /p "FOLDER=Folder path (without quote marks): "
if "%FOLDER%"=="" exit /b 1
set "OUT=%~dp0returns\%RANDOM%-%RANDOM%"
python hand.py --folder "%FOLDER%" --recipe recipe.json --out "%OUT%"
echo Look in "%OUT%" for the return report and, if successful, movement.json.
pause
