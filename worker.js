// Cloudflare Worker — این فایل را در Worker جدیدت قرار بده.
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
      status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }
    });
    if (request.method === "GET") return json({ ok: true, name: "APEX AI" });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!env.AI) return json({ error: "اتصال Workers AI تنظیم نشده است." }, 500);

    try {
      const body = await request.json();
      const message = String(body.message || "").slice(0, 12000);
      let result;
      if (body.image) {
        const binary = Uint8Array.from(atob(body.image), c => c.charCodeAt(0));
        const modelInput = {
          messages: [{
            role: "user",
            content: [
              { type: "text", text: message || "این تصویر را به فارسی توصیف و تحلیل کن." },
              { type: "image", image: [...binary] }
            ]
          }]
        };
        result = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", modelInput);
      } else {
        result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          messages: [
            { role: "system", content: "تو دستیار APEX AI هستی. دقیق، مفید و دوستانه پاسخ بده. با زبان کاربر پاسخ بده." },
            { role: "user", content: message }
          ]
        });
      }
      return json({ reply: result.response || result.description || "پاسخی دریافت نشد." });
    } catch (error) {
      return json({ error: "خطا در پردازش درخواست: " + error.message }, 500);
    }
  }
};
