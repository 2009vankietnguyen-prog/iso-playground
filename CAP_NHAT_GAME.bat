@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ====================================================
echo   ISO PLAYGROUND - CAP NHAT BAN MOI LEN SERVER
echo ====================================================
echo.

if not exist ".git" (
    echo [LOI] Chua cai dat Git! Hay chay file SETUP_LAN_DAU.bat truoc.
    pause
    exit /b 1
)

git add .
git diff --cached --quiet
if %errorlevel%==0 (
    echo Khong co file nao thay doi so voi ban dang chay tren mang!
    pause
    exit /b 0
)

set /p MSG="Nhap ghi chu ban cap nhat (bo trong de tu dien ngay gio): "
if "%MSG%"=="" set MSG=Update game %date% %time:~0,5%

git commit -m "%MSG%"
echo.
echo Dang day ban moi len GitHub...
git push

if errorlevel 1 (
    echo.
    echo [LOI] Push that bai! Thu chay: git pull --rebase roi thu lai.
) else (
    echo.
    echo ====================================================
    echo   CAP NHAT THANH CONG!
    echo   Cho ~30 giay roi nhan ban be bam Ctrl + Shift + R de choi ban moi!
    echo ====================================================
)
pause
