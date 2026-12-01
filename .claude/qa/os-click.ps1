# 실제 OS 커서로 미리내 창을 클릭하거나 커서만 옮긴다 (SetCursorPos + mouse_event).
# 사용: powershell -NoProfile -ExecutionPolicy Bypass -File os-click.ps1 -X 120 -Y 40          (창 기준 물리 픽셀 클릭)
#       powershell -NoProfile -ExecutionPolicy Bypass -File os-click.ps1 -X 120 -Y 40 -Hover   (커서만 옮김)
#       powershell -NoProfile -ExecutionPolicy Bypass -File os-click.ps1 -List                 (창 핸들·부착 상태만 확인)
# 미리내는 바탕화면의 일부라 다른 창에 가려지면 입력이 닿지 않는다. 가려져 있으면 클릭하지 않고 실패한다.
param([int]$X, [int]$Y, [switch]$List, [switch]$Hover)

Add-Type @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class W {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr p, EnumProc f, IntPtr l);
  [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, IntPtr e);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  public static string ClassOf(IntPtr h) { var c = new StringBuilder(256); GetClassName(h, c, 256); return c.ToString(); }
  public static List<IntPtr> Find() {
    var r = new List<IntPtr>();
    EnumChildWindows(GetDesktopWindow(), (h, l) => {
      var t = new StringBuilder(256); GetWindowText(h, t, 256);
      if (ClassOf(h) == "Chrome_WidgetWin_1" && t.ToString().StartsWith("미리내")) r.Add(h);
      return true;
    }, IntPtr.Zero);
    return r;
  }
}
'@

$hwnds = [W]::Find()
if ($hwnds.Count -eq 0) { Write-Error '미리내 창을 찾지 못함 (앱이 떠 있는지 확인)'; exit 1 }
# 부착 상태면 부모가 Progman(또는 SHELLDLL_DefView를 담은 WorkerW)이다
$hwnds | ForEach-Object { $p = [W]::GetAncestor($_, 1); "hwnd=0x{0:X} parent={1} attached={2}" -f $_.ToInt64(), [W]::ClassOf($p), ($p -ne [W]::GetDesktopWindow()) }
if ($List) { exit 0 }
if ($hwnds.Count -gt 1) { Write-Error '창이 여러 개라 대상을 정할 수 없음'; exit 1 }

$h = $hwnds[0]
$r = New-Object W+RECT; [void][W]::GetWindowRect($h, [ref]$r)
$pt = New-Object W+POINT; $pt.X = $r.L + $X; $pt.Y = $r.T + $Y
if ([W]::GetAncestor([W]::WindowFromPoint($pt), 2) -ne $h) { Write-Error "($X, $Y) 자리가 다른 창에 가려져 있음 (Win+D로 바탕화면을 띄운 뒤 다시 실행)"; exit 1 }

[void][W]::SetCursorPos($pt.X, $pt.Y)
Start-Sleep -Milliseconds 100
if ($Hover) { "hovered ($X, $Y)"; exit 0 }
[W]::mouse_event(0x0002, 0, 0, 0, [IntPtr]::Zero)  # MOUSEEVENTF_LEFTDOWN
Start-Sleep -Milliseconds 50
[W]::mouse_event(0x0004, 0, 0, 0, [IntPtr]::Zero)  # MOUSEEVENTF_LEFTUP
"clicked ($X, $Y)"
