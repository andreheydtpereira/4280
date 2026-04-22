(function(){
  "use strict";

  function getVal(id){
    var el = document.getElementById(id);
    return el ? String(el.value || "").trim() : "";
  }

  function loginInterno(){
    var usuario = getVal("usuario") || getVal("login") || getVal("email");
    var senha = getVal("senha") || getVal("password");

    if(!usuario || !senha){
      alert("Preencha usuário e senha.");
      return false;
    }

    if(typeof window.realLoginInterno === "function"){
      return window.safeExecute("realLoginInterno", function(){
        return window.realLoginInterno(usuario, senha);
      });
    }

    console.log("Modo protegido: loginInterno fallback executado para", usuario);
    var box = document.getElementById("erro-app");
    if(box){
      box.style.display = "none";
    }
    return true;
  }

  function initLoginBindings(){
    window.registerGlobalFunction("loginInterno", loginInterno);

    var btnPrincipal = document.getElementById("btnEntrar");
    if(btnPrincipal){
      btnPrincipal.addEventListener("click", function(ev){
        ev.preventDefault();
        window.safeExecute("loginInterno:click", function(){ return window.loginInterno(); });
      });
    }

    ["usuario","login","email","senha","password"].forEach(function(id){
      var el = document.getElementById(id);
      if(el){
        el.addEventListener("keydown", function(ev){
          if(ev.key === "Enter"){
            ev.preventDefault();
            window.safeExecute("loginInterno:enter", function(){ return window.loginInterno(); });
          }
        });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function(){
    window.safeExecute("initLoginBindings", initLoginBindings);
  });
})();