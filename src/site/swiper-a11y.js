/*
  SWIPER ACCESSIBILITY: slides get role listitem inside role list. Hooks: [role="list"].swiper-wrapper
*/
(function () {
  function fixSwiperRoles() {
    document.querySelectorAll('[role="list"].swiper-wrapper').forEach(function (list) {
      list.querySelectorAll('[role="group"]').forEach(function (child) {
        child.setAttribute('role', 'listitem');
      });
    });
  }

  // Wait for Swiper init and Webflow render
  window.addEventListener('load', function () {
    setTimeout(fixSwiperRoles, 300);
  });
})();
