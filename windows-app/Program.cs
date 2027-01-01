using System.Net;
using System.Text;
using Microsoft.Web.WebView2.WinForms;

namespace SinaDaftarHesab;

internal static class Program
{
    private const string Prefix = "http://localhost:47831/";
    private static HttpListener? server;
    private static string root = Path.Combine(AppContext.BaseDirectory, "wwwroot");
    private static CancellationTokenSource stop = new();

    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();
        var form = new MainForm();
        form.FormClosed += (_, _) =>
        {
            stop.Cancel();
            try { server?.Stop(); server?.Close(); } catch { }
        };
        Application.Run(form);
    }

    internal static async Task StartServerAsync()
    {
        server = new HttpListener();
        server.Prefixes.Add(Prefix);
        server.Start();
        _ = Task.Run(async () =>
        {
            while (!stop.IsCancellationRequested && server.IsListening)
            {
                HttpListenerContext context;
                try { context = await server.GetContextAsync(); }
                catch { break; }
                _ = Task.Run(() => ServeAsync(context));
            }
        });
    }

    private static async Task ServeAsync(HttpListenerContext context)
    {
        try
        {
            var relative = Uri.UnescapeDataString(context.Request.Url?.AbsolutePath.TrimStart('/') ?? "");
            if (string.IsNullOrWhiteSpace(relative)) relative = "index.html";
            var path = Path.GetFullPath(Path.Combine(root, relative.Replace('/', Path.DirectorySeparatorChar)));
            if (!path.StartsWith(Path.GetFullPath(root) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)
                && !string.Equals(path, Path.Combine(root, "index.html"), StringComparison.OrdinalIgnoreCase))
            {
                context.Response.StatusCode = 403;
                context.Response.Close();
                return;
            }
            if (!File.Exists(path))
            {
                context.Response.StatusCode = 404;
                context.Response.Close();
                return;
            }
            var ext = Path.GetExtension(path).ToLowerInvariant();
            context.Response.ContentType = ext switch
            {
                ".html" => "text/html; charset=utf-8",
                ".js" => "text/javascript; charset=utf-8",
                ".css" => "text/css; charset=utf-8",
                ".json" or ".webmanifest" => "application/manifest+json; charset=utf-8",
                ".svg" => "image/svg+xml",
                ".png" => "image/png",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".webp" => "image/webp",
                _ => "application/octet-stream"
            };
            context.Response.Headers["Cache-Control"] = "no-store";
            var bytes = await File.ReadAllBytesAsync(path);
            context.Response.ContentLength64 = bytes.Length;
            await context.Response.OutputStream.WriteAsync(bytes);
            context.Response.Close();
        }
        catch { try { context.Response.Abort(); } catch { } }
    }

    private sealed class MainForm : Form
    {
        private readonly WebView2 browser = new();

        public MainForm()
        {
            Text = "Sina Pure Foods | دفتر الحسابات";
            Width = 1440;
            Height = 940;
            MinimumSize = new Size(980, 650);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(8, 19, 33);
            KeyPreview = true;
            Controls.Add(browser);
            browser.Dock = DockStyle.Fill;
            Shown += async (_, _) => await InitializeBrowserAsync();
            KeyDown += (_, e) =>
            {
                if (e.KeyCode == Keys.Escape && browser.CanGoBack)
                {
                    browser.GoBack();
                    e.Handled = true;
                }
                else if (e.Alt && e.KeyCode == Keys.Left && browser.CanGoBack)
                {
                    browser.GoBack();
                    e.Handled = true;
                }
            };
        }

        private async Task InitializeBrowserAsync()
        {
            try
            {
                await StartServerAsync();
                await browser.EnsureCoreWebView2Async();
                browser.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
                browser.CoreWebView2.Settings.IsStatusBarEnabled = false;
                browser.CoreWebView2.Settings.AreDevToolsEnabled = false;
                browser.CoreWebView2.NewWindowRequested += (_, e) =>
                {
                    e.Handled = true;
                    if (Uri.TryCreate(e.Uri, UriKind.Absolute, out var uri) &&
                        (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
                    {
                        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
                    }
                };
                browser.Source = new Uri(Prefix + "index.html");
            }
            catch (Exception ex)
            {
                MessageBox.Show("تعذر تشغيل دفتر الحسابات: " + ex.Message, "Sina Pure Foods",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }
    }
}
