@echo off
rem MUDMUE Jim beat-server — ดับเบิลคลิกได้เลย
rem ครั้งแรกจะสร้าง .venv และติดตั้ง yt-dlp ให้เอง
rem ส่ง argument ต่อได้ เช่น  start.bat --cookies-from-browser firefox
rem แยกกลอง/เสียงร้อง (ตัวเลือก): ดู requirements-stems.txt
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    echo กำลังสร้าง .venv ครั้งแรก...
    python -m venv .venv || goto :error
    ".venv\Scripts\python.exe" -m pip install --upgrade pip >nul
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto :error
)
".venv\Scripts\python.exe" server.py %*
goto :eof
:error
echo ติดตั้งไม่สำเร็จ ดู error ด้านบน
pause
