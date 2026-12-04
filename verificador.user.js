// ==UserScript==
// @name         Verificador Danny Ventas
// @namespace    https://juanitoopi.github.io/recargas-ff/
// @version      1.0.0
// @description  Revisa en PagoStore los IDs pendientes de tu página y le manda el precio al cliente. Corre solo mientras PagoStore esté abierto.
// @match        https://pagostore.garena.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://juanitoopi.github.io/recargas-ff/verificador.user.js
// @downloadURL  https://juanitoopi.github.io/recargas-ff/verificador.user.js
// ==/UserScript==

(() => {
  "use strict";
  if (window.top !== window.self || window.__dvVerificador) return;
  window.__dvVerificador = true;

  const SB = "https://aacxfhbjmujzytehzngh.supabase.co/rest/v1/rpc/";
  const KEY = "sb_publishable_jaM6hwP18X3zLtSNVPgZvQ_EK6lYVUy";
  const MONTOS = [100, 310, 520, 1060, 2180, 5600];
  const CADA = 15000;               // revisar cada 15 s
  const RECARGA_CADA = 6 * 3600e3;  // recargar PagoStore cada 6 h para refrescar la sesión
  const inicio = Date.now();

  // Caja de estado abajo a la derecha
  const caja = document.createElement("div");
  caja.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#14052b;color:#fff;font:600 14px system-ui,sans-serif;padding:12px 14px;border-radius:12px;border:2px solid #ffcf3f;max-width:300px;box-shadow:0 6px 24px #0008;line-height:1.35";
  document.body.appendChild(caja);
  const mostrar = (t) => { caja.textContent = "⚡ " + t; };

  const leerClave = () => { try { return localStorage.getItem("dv_clave"); } catch (e) { return null; } };
  const guardarClave = (v) => { try { v ? localStorage.setItem("dv_clave", v) : localStorage.removeItem("dv_clave"); } catch (e) {} };
  let clave = leerClave();
  if (!clave) {
    clave = prompt("Verificador Danny Ventas: escribe la clave de tu panel (solo se pide una vez en este navegador)");
    if (!clave) { mostrar("Falta la clave del panel. Recarga la página para escribirla."); return; }
    guardarClave(clave);
  }

  const rpc = (fn, body) => fetch(SB + fn, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((r) => r.json());
  const esperar = (ms) => new Promise((s) => setTimeout(s, ms));
  const latido = (msg) => rpc("panel_latido", { p_clave: clave, p_msg: msg }).catch(() => {});

  async function revisarId(id) {
    const l = await fetch("/api/auth/player_id_login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_id: 100067, login_id: id }),
    });
    if (!l.ok) { const e = new Error("PagoStore respondió " + l.status); e.bloqueo = true; throw e; }
    const d = await l.json();
    if (d.error || !d.open_id) return { estado: "no_existe" };
    const c = await fetch("/api/shop/apps/channels?app_id=100067&packed_role_id=0&region=DO&language=es");
    if (!c.ok) { const e = new Error("PagoStore respondió " + c.status); e.bloqueo = true; throw e; }
    const datos = await c.json();
    const promo = {};
    MONTOS.forEach((m) => { promo[m] = false; });
    (datos.channels || []).filter((x) => x.currency === "DOP").forEach((x) => (x.items || []).forEach((i) => {
      const desc = (i.promo && i.promo.discount_currency_amount > 0) ||
        (i.original_currency_amount && i.currency_amount < i.original_currency_amount);
      if (i.app_point_amount in promo && desc) promo[i.app_point_amount] = true;
    }));
    return { estado: "listo", nickname: d.nickname || null, promo };
  }

  let revisados = 0, fallosSeguidos = 0;

  async function ciclo() {
    try {
      const r = await rpc("panel_listar", { p_clave: clave });
      if (!r.ok) {
        guardarClave(null);
        mostrar("La clave no coincide con la de tu panel. Recarga la página y escríbela de nuevo.");
        return; // se detiene hasta recargar
      }
      const pendientes = r.items.filter((i) => i.estado === "pendiente");
      for (const it of pendientes) {
        mostrar("Revisando " + it.player_id + "…");
        const v = await revisarId(it.player_id);
        await rpc("panel_responder", { p_clave: clave, p_id: it.id, p_estado: v.estado, p_nickname: v.nickname || null, p_promo: v.promo || null });
        revisados++;
        await esperar(1500);
      }
      fallosSeguidos = 0;
      try { sessionStorage.removeItem("dv_recargas"); } catch (x) {}
      const hora = new Date().toLocaleTimeString();
      mostrar("Verificador activo · " + revisados + " revisados · " + hora + ". Deja esta pestaña abierta.");
      latido("Activo · " + revisados + " revisados desde " + new Date(inicio).toLocaleTimeString());
    } catch (e) {
      fallosSeguidos++;
      if (e.bloqueo) {
        let n = 0;
        try { n = +sessionStorage.getItem("dv_recargas") || 0; } catch (x) {}
        if (n >= 3) {
          mostrar("PagoStore sigue sin responder. Puede que pida una verificación: entra a esta pestaña, resuélvela y recarga.");
          latido("Detenido: PagoStore no responde o pide verificación. Hay que entrar a revisarlo.");
          try { sessionStorage.removeItem("dv_recargas"); } catch (x) {}
          return;
        }
        try { sessionStorage.setItem("dv_recargas", String(n + 1)); } catch (x) {}
        mostrar(e.message + ". Recargo PagoStore en " + (n + 1) * 2 + " minutos…");
        latido("PagoStore no respondió (" + e.message + "). Recargando la página.");
        setTimeout(() => location.reload(), (n + 1) * 120000);
        return;
      }
      mostrar("Sin conexión (" + e.message + "). Reintento en 15 s.");
      if (fallosSeguidos === 1) latido("Problema de conexión: " + e.message);
    }
    if (Date.now() - inicio > RECARGA_CADA) { location.reload(); return; }
    setTimeout(ciclo, CADA);
  }

  mostrar("Iniciando…");
  ciclo();
})();
