/* index.js — extracted from index.html */
(function(){
      'use strict';
      // openLink and hover glow
      window.openLink = function(u){ window.open(u, "_blank"); };
      document.querySelectorAll('.card').forEach(card=>{
        card.addEventListener('mouseenter', ()=> card.style.boxShadow='0 0 30px rgba(0,255,157,0.15)');
        card.addEventListener('mouseleave', ()=> card.style.boxShadow='');
      });
    })();
