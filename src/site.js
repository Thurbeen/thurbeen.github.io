document.querySelectorAll('video').forEach((video) => {
  video.play = () => {};
});

const inView = new IntersectionObserver((marks) => {
  marks.forEach(({ target, isIntersecting }) => target.firstElementChild.classList.toggle('is-away', !isIntersecting));
});
document.querySelectorAll('.mark').forEach((mark) => inView.observe(mark));
