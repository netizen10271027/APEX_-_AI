// آدرس Worker خودت را پس از انتشار اینجا قرار بده.
const API_URL = "https://apex-ai.1alif02191190.workers.dev";

const form = document.getElementById("chatForm");
const input = document.getElementById("promptInput");
const messages = document.getElementById("messages");
const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const imageName = document.getElementById("imageName");
const removeImage = document.getElementById("removeImage");
const sendButton = document.getElementById("sendButton");
let selectedImage = null;
let busy = false;

function removeWelcome() {
  const welcome = document.getElementById("welcomeMessage");
  if (welcome) welcome.remove();
}
function addMessage(role, text, imageUrl) {
  removeWelcome();
  const el = document.createElement("div");
  el.className = `message ${role}`;
  el.textContent = text || "";
  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "تصویر ارسال‌شده";
    el.appendChild(img);
  }
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}
function resetImage() {
  selectedImage = null;
  imageInput.value = "";
  imagePreview.hidden = true;
  imageName.textContent = "";
}
imageInput.addEventListener("change", () => {
  const file = imageInput.files && imageInput.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    addMessage("error", "لطفاً یک فایل تصویری انتخاب کن.");
    resetImage();
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    addMessage("error", "حجم تصویر باید کمتر از ۵ مگابایت باشد.");
    resetImage();
    return;
  }
  selectedImage = file;
  imageName.textContent = `تصویر انتخاب‌شده: ${file.name}`;
  imagePreview.hidden = false;
});
removeImage.addEventListener("click", resetImage);

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const prompt = input.value.trim();
  if (!prompt && !selectedImage) return;
  if (API_URL.includes("PASTE_CLOUDFLARE")) {
    addMessage("error", "برای فعال شدن هوش مصنوعی، ابتدا آدرس Cloudflare Worker را در app.js قرار بده.");
    return;
  }

  let imageUrl = null;
  if (selectedImage) imageUrl = URL.createObjectURL(selectedImage);
  addMessage("user", prompt || "لطفاً این تصویر را بررسی کن.", imageUrl);
  input.value = "";
  const image = selectedImage;
  resetImage();

  busy = true;
  sendButton.disabled = true;
  const waiting = addMessage("assistant", "در حال فکر کردن…");
  try {
    const body = { message: prompt };
    if (image) {
      body.image = await fileToBase64(image);
      body.mimeType = image.type;
    }
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `خطای سرور (${response.status})`);
    waiting.textContent = data.reply || "پاسخی دریافت نشد.";
  } catch (error) {
    waiting.classList.add("error");
    waiting.textContent = `ارتباط برقرار نشد: ${error.message}`;
  } finally {
    busy = false;
    sendButton.disabled = false;
    messages.scrollTop = messages.scrollHeight;
  }
});

document.getElementById("newChat").addEventListener("click", () => {
  messages.innerHTML = "";
  messages.appendChild(createWelcome());
});
document.getElementById("clearChat").addEventListener("click", () => {
  messages.innerHTML = "";
  messages.appendChild(createWelcome());
});
function createWelcome() {
  const wrap = document.createElement("div");
  wrap.className = "welcome-message";
  wrap.id = "welcomeMessage";
  wrap.innerHTML = `<div class="welcome-symbol">A<span>✦</span></div><div class="welcome-kicker">WELCOME TO APEX</div><h3>امروز چه چیزی <span>می‌سازیم؟</span></h3><p>هر چیزی در ذهنته بپرس؛ از یک سؤال ساده تا یک ایده بزرگ.</p><div class="suggestions"><button class="suggestion" data-prompt="برای من یک ایده خلاقانه برای ساخت سایت پیشنهاد بده.">✧ ایده‌پردازی خلاقانه</button><button class="suggestion" data-prompt="مفهوم هوش مصنوعی را ساده توضیح بده.">⌘ یادگیری و توضیح</button><button class="suggestion" data-prompt="در نوشتن یک برنامه ساده کمکم کن.">▣ کمک در برنامه‌نویسی</button></div>`;
  return wrap;
}
messages.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-prompt]");
  if (!btn) return;
  input.value = btn.dataset.prompt;
  input.focus();
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 120) + "px";
});
document.getElementById("mobileMenu").addEventListener("click", () => {
  document.querySelector(".main-nav").classList.toggle("open");
});
document.querySelectorAll(".main-nav a").forEach(a => a.addEventListener("click", () => {
  document.querySelector(".main-nav").classList.remove("open");
}));
