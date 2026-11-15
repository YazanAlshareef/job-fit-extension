const $ = (id) => document.getElementById(id);

chrome.storage.local.get(["apiKey", "profile"]).then(({ apiKey, profile }) => {
  $("apiKey").value = apiKey ?? "";
  $("profile").value = profile ?? "";
});

$("save").addEventListener("click", async () => {
  try {
    await chrome.storage.local.set({ apiKey: $("apiKey").value.trim(), profile: $("profile").value.trim() });
    $("status").textContent = "Saved.";
  } catch {
    $("status").textContent = "Could not save. Reload the page and try again.";
  }
  setTimeout(() => ($("status").textContent = ""), 2000);
});
