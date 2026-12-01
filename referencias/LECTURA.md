# Lectura de las fotos — JB Barber Shop (Jhanky Barber)

Fotos en `referencias/fotos/`. Medidas estimadas con objetos estándar como escala (puerta ≈ 2.05 × 0.86 m,
baldosa ≈ 0.60 m, silla de barbero ≈ 0.56 m de ancho, aire split ≈ 0.95 m, sofá modular ≈ 1.12 m por cuerpo).

## Desde dónde se tomó cada foto

| Foto | Cámara | Mira hacia |
|---|---|---|
| `sala-sofa-luz-hexagonal.jpg` (1) | alta, junto a la puerta de vidrio | el fondo (puerta negra) |
| `sala-espejos-aire.jpg` (2) | alta, junto a la puerta de vidrio | el fondo, con la pared de espejos a la derecha |
| `sala-entrada-ventana-televisor.jpg` (3) | alta, en el fondo | la calle (ventana, poste, puerta de vidrio) |
| `sala-puerta-negra-silla.jpg` (4) | alta, junto a la puerta de vidrio | el fondo y la pared de espejos hasta el televisor |
| `letrero-logo.jpg` (5) | de frente | letrero JB sobre el papel de piedra |
| `caja-maquinas.jpg` (6) | de frente | caja de herramientas con las máquinas |

## Coordenadas del modelo

Metros, Y arriba (three.js). `x`: pared del sofá (−1.65) → pared de espejos (+1.65).
`z`: pared del fondo (−2.3) → pared de la calle (+2.3). Piso en 0; altura de paredes 2.5.
Cuarto de **3.3 × 4.6 m**.

```
                       PARED DE LA CALLE (z +2.3)
  ┌──[puerta vidrio]──(poste)──[ ventana con reja ]─────────────┐
  │                               silla                   TV    │  ← TV alto en la pared de espejos,
  │                                              parlante ▣ ▤ bin│    junto a la esquina de la calle
  │ ┌────┐                                        espejo angosto │
  │ │    │ letrero JB                                  QR, certif.│
  │ │SOFÁ│                                   ┌─┐ columna saliente │
  │ │    │                     ◜tapete◝      │ │ lista de precios │
  │ │    │                       SILLA →     espejo largo + 2 tubos│
  │ │    │ repisa con arbolito               + aire acondicionado │
  │ └────┘                               caja de máquinas + repisa│
  │▌escoba [puerta negra]  [silla][silla] [col. baja + capas]  ▌  │  ← columnas negras en ambas esquinas
  └────────────────────────────────────────────────────────────────┘
                       PARED DEL FONDO (z −2.3)        aro de luz en brazo
```

## Inventario, pared por pared

### Pared del fondo (fotos 1, 2, 4)
- **Columna negra** de piso a techo en la esquina con el sofá (0.24 × 0.2 m).
- **Puerta negra** lisa, 0.86 × 2.04 m, marco negro, manija cromada (`Door`, hotspot "Cómo llegar").
- **Escoba** apoyada junto a la columna (palo de madera clara).
- **Afiches** (texturas recortadas de la foto 1): portapapeles con calendario, cuadro negro "Barber Shop",
  foto pequeña, placa verde, afiche de una barbería, letrero negro "JB" pequeño.
- **Morral negro** colgado.
- **2 sillas de espera**: marco tubular negro, asiento y espaldar de cuero gris marmoleado; caja roja de secador sobre una.
- **Columna baja de piedra** (0.42 × 1.42 × 0.26 m) cerca de la esquina de los espejos.
- **Perchero** negro de 4 ganchos: capa negra larga, capa blanca y una de colores (morado/azul).
- **Letrero de servicios** apoyado en el piso.

### Pared de espejos (fotos 2, 3, 4, 6)
- **Columna negra** en la esquina del fondo, con repisa, nicho de piedra y bidón azul.
- **Aro de luz** blanco en brazo metálico horizontal desde la esquina.
- **Caja de herramientas** (`Counter`, foto 6): gabinete inferior con 2 cajones y puerta, tapa de goma,
  ruedas; cofre superior con 3 cajones pequeños + 4 anchos, manijas cromadas, cerradura; tapa abierta con
  guías de peine; **8 máquinas** en bases de carga: 2 azules, 3 negras con dorado, 2 lima "Compact",
  1 amarilla Kemei; brocha.
- **Repisa negra** de productos encima: ceras Nishman azules, sprays y lociones.
- **Reloj** negro con números dorados, arriba al fondo (foto 3).
- **Espejo largo** sin marco (1.72 × 1.13 m) (`Mirror`, hotspot "Cortes").
- **Doble lámpara fluorescente** blanca y **aire acondicionado split** blanco encima del espejo (fotos 2, 3).
- **Columna saliente de piedra** con la **lista de precios** (negra), luego **certificado JB**, **QR "Paga aquí"**
  y **repisa de vidrio** con spray morado y frasco (texturas recortadas de la foto 4).
- **Espejo angosto** (0.53 × 0.82 m).
- **Televisor** plano ≈ 36″ alto, en el extremo de la calle de esta pared (`TV`/`TV_Screen`, fotos 3 y 4).
- Debajo: **parlante** negro sobre un mueble y **papelera de pedal**.

### Pared del sofá (fotos 1, 2, 3)
- **Listón de madera clara** a ras de piso.
- **Sofá modular** de 2 cuerpos sin brazos, terciopelo negro, patas cromadas; cojín de hojas gris/blanco
  en el extremo del fondo, cojín negro en el otro cuerpo y una cabecera suelta.
- **Letrero circular JB** (0.78 m) sobre el sofá (logo recortado de la foto 5).
- **Repisa** con caja navideña y **arbolito** con esferas rojas (el árbol de la foto 3 está en esta repisa).

### Pared de la calle (foto 3)
- **Ventana** de aluminio blanco con parteluz, **reja negra con volutas** y la vista nocturna de la calle (recortada de la foto 3).
- **Silla de espera** bajo la ventana.
- **Poste de barbero** arriba, entre la ventana y la puerta.
- **Puerta de vidrio** con marco de aluminio blanco: vidrio esmerilado arriba, oscuro abajo.

### Centro y techo
- **Silla de barbero** (`Chair`): base redonda negra brillante, columna cromada con aro, asiento y espaldar
  capitoneados en rombos, cabecera, apoyabrazos acolchados con **tapas cromadas**, reposapiés cromado,
  palanca. Mira al espejo largo. **Tapete antifatiga** en media luna, lado recto hacia los espejos.
- **Piso**: porcelanato gris claro de 0.60 m, tipo mármol.
- **Techo**: negro irregular; **panel LED hexagonal** (6 hexágonos) y **tubo LED** frontal.
- **Luces de hadas** en guirnaldas por lo alto de las paredes y un hilo que baja junto a la puerta.

## Iluminación
Blanca fría (≈ 6500 K) del panel hexagonal y los tubos; las luces de hadas son decorativas; por la
ventana entra luz cálida de la calle. Horneado en Cycles a un lightmap.

## Diorama (como la referencia "Sala de perfumes en 3D")
Vista isométrica de esquina: se ven la **pared del fondo** y la **pared de espejos**, que concentran casi
todo lo de las fotos. Sin techo, sin pared de la calle y sin pared del sofá, sobre una plataforma con canto.
El sofá queda suelto en el borde, como el sillón de la referencia.

**Lo que no entra en la vista isométrica** (sí está modelado, en `modelo/barberia.py`, y se ve en las vistas de comparación):
el letrero JB y la repisa navideña (pared del sofá), la ventana, el poste y la puerta de vidrio (pared de la calle),
el panel hexagonal y el tubo (techo).

## Supuestos
- Medidas por proporción (no hay planos).
- Una sola silla de barbero: la otra que se ve en la foto 3 es su reflejo en el espejo.
- Las fotos 2 y 6 muestran muebles distintos junto al espejo (dos carritos / una caja de herramientas):
  se modela la caja de herramientas de las fotos 3 y 6.
- El contenido exacto de las repisas se simplifica a frascos y latas con los colores de las fotos.
- En el cuadro de la pared parece leerse "304 436 2476": no se usa hasta que el dueño lo confirme.
