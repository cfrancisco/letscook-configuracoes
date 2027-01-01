// Movimentos medidos a partir do canto direito de baixo (x=5,1 z=-3,1), a 4 unidades por segundo.
export const passos = (g) => { const ate = async (k, ms) => { await g.page.keyboard.down(k); await g.espera(ms); await g.page.keyboard.up(k); await g.espera(200); };
  const canto = async () => { await ate("KeyS", 1500); await ate("KeyD", 3200); };
  const x = async (alvo) => { await canto(); await ate("KeyA", (5.13 - alvo) * 250); await ate("KeyS", 300); };
  const espaco = async () => { await g.tecla("Space", 150); await g.espera(300); };
  return { ate, canto, x, espaco }; };
export async function salada(g, r, entregar) { const p = passos(g);
  for (let n = 1; n <= 2; n++) { await p.x(4); await p.espaco(); await g.foto(r + "-alface" + n); await p.x(0); await p.espaco(); }
  await p.x(0); await p.espaco(); await g.foto(r + "-prato");
  if (entregar) { await p.ate("KeyA", 3200); await p.ate("KeyW", 1130); await p.ate("KeyA", 400); await g.foto(r + "-entrega"); await p.espaco(); await g.espera(1200); await g.foto(r + "-entregou"); } }
export async function pedirCorte(g, r) { const p = passos(g); await p.x(2); await p.espaco(); await g.foto(r + "-tomate"); await p.ate("KeyA", 250); await p.ate("KeyW", 1500); await p.espaco(); await p.espaco(); await g.espera(2500); await g.foto(r + "-pediu"); await g.espera(6000); await g.foto(r + "-devolveu"); }
