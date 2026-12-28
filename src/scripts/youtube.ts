// Swaps the play link for YouTube's cookie-free player on click. Without JavaScript the link opens YouTube.
for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-youtube]')) {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1`;
    frame.title = link.dataset.title!;
    frame.allow = 'autoplay; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
    link.replaceWith(frame);
    frame.focus();
  });
}
