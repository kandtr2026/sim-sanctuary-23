/**
 * Chép chữ vào clipboard: thử `navigator.clipboard.writeText`, hỏng thì rơi về
 * `document.execCommand("copy")` qua một textarea ẩn. Trả `true` khi chép được.
 * Dùng chung cho các nút "chép câu rồi mở Zalo" (Zalo không nhận nội dung soạn
 * sẵn qua URL — xem useConversionTracker).
 */
export const copyText = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* rơi xuống fallback */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
};
