// Copies the email address and says what really happened.
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const out = document.getElementById(button.getAttribute('aria-describedby')!)!;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      out.textContent = button.dataset.ok!;
    } catch {
      out.textContent = button.dataset.fail!;
    }
  });
}
