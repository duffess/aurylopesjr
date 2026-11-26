// As curvas da casa, registradas no GSAP uma vez. O motion inteiro importa o gsap daqui.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
// o foco que desce: sai devagar, atravessa e assenta
CustomEase.create('foco', '0.62, 0, 0.16, 1');
// o que chega: rápido no começo, assenta longo (a mesma curva --out do CSS)
CustomEase.create('chega', '0.16, 1, 0.3, 1');

export { gsap };
