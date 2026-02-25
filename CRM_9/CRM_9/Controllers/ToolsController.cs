using Microsoft.AspNetCore.Mvc;

namespace CRM_9.Controllers
{
    public class ToolsController : Controller
    {
        public IActionResult ClearCookies()
        {
            foreach (var cookie in Request.Cookies.Keys)
            {
                Response.Cookies.Delete(cookie);
            }

            return Content("Tüm çerezler temizlendi. Şimdi sayfayı yeniden başlatabilirsiniz.");
        }
    }
}
