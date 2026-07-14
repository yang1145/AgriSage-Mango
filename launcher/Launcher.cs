// 桂收 · 芒果专用版 启动器（无控制台窗口）
using System;
using System.Diagnostics;
using System.IO;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

internal static class Program
{
    private const int Port = 8787;

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        try
        {
            string root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(
                Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            string node = Path.Combine(root, "runtime", "node.exe");
            string server = Path.Combine(root, "app", "server", "index.mjs");
            string web = Path.Combine(root, "app", "web");

            if (!File.Exists(node))
            {
                MessageBox.Show("未找到 runtime\\node.exe，请重新安装。", "桂收芒果",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            if (!File.Exists(server))
            {
                MessageBox.Show("未找到 app\\server\\index.mjs，请重新安装。", "桂收芒果",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }

            string dataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "AgriSage-Mango");
            Directory.CreateDirectory(dataDir);

            if (!IsPortOpen("127.0.0.1", Port))
            {
                var psi = new ProcessStartInfo
                {
                    FileName = node,
                    Arguments = "\"" + server + "\"",
                    WorkingDirectory = root,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden,
                };
                psi.EnvironmentVariables["PORT"] = Port.ToString();
                psi.EnvironmentVariables["AGRI_SAGE_PACKAGED"] = "1";
                psi.EnvironmentVariables["WEB_DIST"] = web;
                psi.EnvironmentVariables["AGRI_SAGE_DATA_DIR"] = dataDir;

                Process.Start(psi);

                if (!WaitForHealth(Port, 30000))
                {
                    MessageBox.Show(
                        "服务启动超时。请检查端口 " + Port + " 是否被占用。",
                        "桂收芒果",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error);
                    return;
                }
            }

            Process.Start(new ProcessStartInfo
            {
                FileName = "http://127.0.0.1:" + Port + "/",
                UseShellExecute = true,
            });
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, "桂收芒果启动失败",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private static bool IsPortOpen(string host, int port)
    {
        try
        {
            using (var c = new TcpClient())
            {
                var ar = c.BeginConnect(host, port, null, null);
                bool ok = ar.AsyncWaitHandle.WaitOne(400);
                if (!ok) return false;
                c.EndConnect(ar);
                return true;
            }
        }
        catch
        {
            return false;
        }
    }

    private static bool WaitForHealth(int port, int timeoutMs)
    {
        int waited = 0;
        while (waited < timeoutMs)
        {
            if (IsPortOpen("127.0.0.1", port))
            {
                try
                {
                    // 简单 TCP 就绪即可；HTTP 再等一轮
                    Thread.Sleep(300);
                    return true;
                }
                catch { /* continue */ }
            }
            Thread.Sleep(500);
            waited += 500;
        }
        return false;
    }
}
