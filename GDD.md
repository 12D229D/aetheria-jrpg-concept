# GAME DESIGN DOCUMENT (GDD)
# AETHERIA: RESONANCE OF THE SHATTERED TIDE

---

## 1. Visión General del Proyecto
- **Título Provisional:** *Aetheria: Resonance of the Shattered Tide*
- **Género:** JRPG de Acción Cinemática & Estrategia Táctica Híbrida (AAA Scope).
- **Target Audience:** Jugadores entusiastas de narrativas ricas estilo *Final Fantasy*, *Nier*, *Xenoblade*, buscando frescura temática sin clichés de fantasía medieval estándar.
- **Motor Objetivo:** Unreal Engine 5 (Nanite, Lumen, StateTree para IA de party).

---

## 2. Premisa y Construcción de Mundo (Worldbuilding)

### 2.1 La Física Litomorfa: El Tellur-Harmónico
El planeta *Vaelis* no funciona con "éter" o "magia mística". Su física basal se rige por las propiedades de las **Teluritas de Banda Profunda**: aleaciones minerales piezoeléctricas incrustadas en el manto que vibran a frecuencias electromagnéticas concretas que estabilizan la gravedad superficial.

### 2.2 La Fractura del Tono y el Silencio Vacuo
Hace un siglo, el desastre tecnológico del *Proyecto Clímax* fracturó el manto, creando gigantescas placas continentales suspendidas en el cielo por repulsión magnética: las **Plataformas de Tensión**. Entre las placas yace el **Silencio Vacuo**, un abismo ionizado letal sin atmósfera respirable ni gravedad fija.

### 2.3 Facciones en Conflicto
1. **El Primado Sintónico de Aurelia:** Teocracia tecnocrática de las plataformas superiores. Impone el dogma de la *Atonía* (supresión neural de emociones mediante microondas para prevenir perturbaciones armónicas).
2. **Los Clanes de la Escoria:** Pobladores de los estratos mineros inferiores que sufren la *Petrogénesis* (calcificación celular por inhalación de polvo piezoeléctrico).
3. **El Cónclave de los Transductores:** Guerrilla de tecno-herejes biomecánicos que pretenden forzar una inversión electromagnética global.
4. **La Amenaza Cósmica (El Silenciador Primordial / Null-Vector):** Entidad astronómica sin masa que absorbe cualquier vibración sonora, cinética y vital, petrificando continentes en zonas de "Cero Absoluto".

---

## 3. Grupo Protagonista (The Party)

| Personaje | Clase / Arquetipo | Herramienta de Combate | Arco Narrativo & Rasgo Clave |
| :--- | :--- | :--- | :--- |
| **Kaelen Voss (28)** | Afinador de Falla (Vanguardia) | *Bifurcador de Frecuencia* (Espada diapasón de titanio ultraligero que vibra a velocidades ultrasónicas). | Ex-auditor militar del Primado; degradado tras negarse a pacificar un distrito obrero. Sufre de hiperacusia traumática. |
| **Dra. Lyra Vane (32)** | Litoterapeuta de Choque (Soporte) | *Guantelete Neumático Inyector* (Dispara cápsulas salinas ionizadas para regenerar tejido). | Busca una cura para la etapa terminal de la Petrogénesis que consume a su hermana mayor. |
| **Brant 'El Lastre' (44)** | Pilar Gravitatorio (Defensa/Tanque) | *Escudo Balístico Hidráulico* con arpones de anclaje tectónico. | Capataz minero marcado por la culpa de sellar una galería con operarios dentro para contener una fuga de presión. |
| **Nesta-09 (Autómata)** | Cinetista Autónomo (Control/Rango) | *Cables de Torsión* (Filamentos de tungsteno suspendidos electromagnéticamente). | Androide industrial reprogramado tras un pulso electromagnético del Silenciador; busca descifrar la autoconsciencia. |

---

## 4. Bucle Central de Juego (Core Gameplay Loop)

1. **Exploración Vertical:** Navegación en 3D mediante ganchos magnéticos, planeadores neumáticos y el *Skiff de Tensión* (barcaza aerodeslizadora de plasma frío).
2. **Alertas Barométricas:** El medidor de presión atmosférica regula el alcance de saltos y efectividad de armas de fuego en cercanías del Vacuo.
3. **Transición Continua (Seamless):** Detección visual en el supramundo que transiciona directamente al combate sin pantallas de carga ni arenas cerradas.
4. **Extracción Litomorfa:** Recolección de cristales de torsión de enemigos para forjar afinaciones en el taller.

---

## 5. Sistema de Combate: "Sincronía Cinética"

### 5.1 Tiempo Real + Dilatación Temporal (Slomo 5%)
- Movimiento libre en 3D, evasiones, guardias y combos fluidos.
- **Sin barras ATB pasivas**: El recurso táctico **APM (Medidor de Presión Armónica)** se acumula **únicamente por acciones exitosas** (golpes conectados, desvíos con *parry* sónico y bloqueos en el marco justo).
- Al pulsar el gatillo de comando, el tiempo se ralentiza al 5% (no pausa estática), permitiendo apuntar habilidades de alta precisión o reposicionar aliados.

### 5.2 Disrupción de Masa (Inversión Gravitatoria)
- Cada enemigo muestra su frecuencia intrínseca en Hercios (Hz).
- Al sincronizar ataques elementales sónicos en esa banda, se llena la barra de *Tensión Tectónica*.
- Al llegar al 100%, el enemigo entra en **Inversión Gravitatoria**: flota indefenso durante 6 segundos. Los impactos desprenden componentes de armadura y multiplican el botín.

---

## 6. Personalización: "Matrices Diapasón" (Tuning Arrays)

- **Diapasón Espinal:** Componente dorsal equipado en cada personaje que define su resonancia (*Sub-Grave*, *Ultrasónica*, *Armónica Amplia*).
- **Cristales de Torsión:**
  - *Moduladores de Ataque:* Convierten daño físico en ondas de choque, plasma térmico o radiación ionizante.
  - *Resonadores Pasivos:* Modifican velocidad de evasión, regeneración y sinergia.
  - *Sobretonos:* Habilidades activas ejecutables en el dial táctico.
- **Efectos Sinfónicos:** Sintonizar 3 cristales con la misma frecuencia de onda desata una pasiva resonante colectiva para toda la party.

---

## 7. Dirección de Arte e Identidad Sonora
- **Estética Visual:** Neoclasicismo Brutalista y Deco-Industrial. Mármol con incrustaciones doradas en Aurelia vs. óxido, grafito mate y luces de advertencia ámbar en las minas.
- **Banda Sonora:** Metales graves filarmónicos (tubas, trompas) combinados con violonchelos oscuros, sintetizadores modulares analógicos y percusión sobre vigas de acero.
- **Música Dinámica:** La mezcla orquestal densifica sus capas instrumentales a medida que la tensión tectónica sube, resolviendo en un acorde sinfónico atronador durante la Inversión Gravitatoria.
