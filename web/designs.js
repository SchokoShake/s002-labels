import { DROP, HEART, LEAF, ROUND, arc, around, at, box, circle, dot, oval, place, poly, rays, star } from './art.js';

/**
 * The library's little designs, each drawn as art.js's steps into a square of 48 (or its own `size`), bold enough
 * to print 8 mm small: lines 4 wide, gaps no narrower than 3.
 */
export const GROUPS = { cute: 'Cute' };
export const DESIGNS = new Map();
const add = (group, id, name, words, steps, size = [48, 48]) => DESIGNS.set(id, { id, group, name, words, steps, size });

const fill = (...paths) => ['f', paths.join('')];
const white = (...paths) => ['w', paths.join('')];
const line = (path, width = 4) => ['s', path, width];
const cut = (path, width = 4) => ['e', path, width];
/** The same path on the other side of the square's middle; for paths `place` can move. */
const mirror = (path) => place(path, 48, 0, [-1, 1]);
const both = (path) => path + mirror(path);

add('cute', 'heart', 'Heart', 'love like valentine', [fill(place(HEART, 24, 24.5, 21))]);
add('cute', 'heart-line', 'Heart outline', 'love like valentine', [line(place(HEART, 24, 24.5, 19))]);
add('cute', 'hearts', 'Two hearts', 'love pair couple valentine', [fill(place(HEART, 18, 28, 15, -12), place(HEART, 36, 13, 9.5, 14))]);
add('cute', 'star', 'Star', 'favourite best night', [fill(star(24, 25.5, 5, 23, 10.5))]);
add('cute', 'star-line', 'Star outline', 'favourite best night', [line(star(24, 25.5, 5, 20, 9.5))]);
add('cute', 'sparkle', 'Sparkles', 'shine twinkle magic new clean', [fill(star(19, 28, 4, 18, 5.5), star(37, 11, 4, 9, 3))]);
add('cute', 'smile', 'Smile', 'face happy smiley', [line(circle(24, 24, 20)), fill(circle(17, 19, 3), circle(31, 19, 3)), line(arc(24, 23, 11, 25, 155))]);
add('cute', 'cat', 'Cat', 'pet animal kitten face', [
  fill(both('M6 4L21 12L9 25Z')), white(circle(24, 27, 17)), line(circle(24, 27, 17)),
  fill(circle(17, 25, 2.7), circle(31, 25, 2.7), 'M21.5 30.5L26.5 30.5L24 33.5Z'), line('M19.5 35.5Q21.8 38.2 24 35.5Q26.2 38.2 28.5 35.5', 3),
]);
add('cute', 'dog', 'Dog', 'pet animal puppy face', [
  fill(place(ROUND, 9, 21, [6, 12], 10), place(ROUND, 39, 21, [6, 12], -10)), white(box(11, 8, 26, 32, 12)), line(box(11, 8, 26, 32, 12)),
  fill(circle(18, 21, 2.7), circle(30, 21, 2.7), oval(24, 28.5, 4, 3)), line('M24 31V34M19 34.5Q21.5 37.5 24 34.5Q26.5 37.5 29 34.5', 3),
]);
add('cute', 'bunny', 'Bunny', 'rabbit pet animal easter face', [
  line(place(ROUND, 17, 13, [4.6, 10.5], -8) + place(ROUND, 31, 13, [4.6, 10.5], 8)), white(circle(24, 31, 14)), line(circle(24, 31, 14)),
  fill(circle(18.5, 29, 2.5), circle(29.5, 29, 2.5), 'M22 33.5L26 33.5L24 36Z'), line('M24 36V38.5', 3),
]);
add('cute', 'bear', 'Bear', 'teddy toy animal face', [
  fill(circle(10.5, 11.5, 7.5), circle(37.5, 11.5, 7.5)), white(circle(24, 26, 18)), line(circle(24, 26, 18)),
  fill(circle(16.5, 23, 2.7), circle(31.5, 23, 2.7), oval(24, 30, 3.6, 2.6)), line(oval(24, 32.5, 7.5, 6), 3),
]);
add('cute', 'paw', 'Paw', 'pet dog cat animal print', [fill(
  'M24 23C30 23 36.5 30 36.5 36C36.5 42 30 41 24 41C18 41 11.5 42 11.5 36C11.5 30 18 23 24 23Z',
  place(ROUND, 9, 23, [4.3, 5.8], -25), place(ROUND, 18.5, 12.5, [4.6, 6.2], -8), place(ROUND, 29.5, 12.5, [4.6, 6.2], 8), place(ROUND, 39, 23, [4.3, 5.8], 25),
)]);
add('cute', 'bow', 'Bow', 'ribbon gift hair pretty', [
  fill(both('M22 23L7 11C5 9.5 3 10.5 3 13L3 33C3 35.5 5 36.5 7 35Z'), both('M21 28L13 43L19.5 40L23.5 31Z')), fill(box(19, 17, 10, 12, 3.5)),
]);
add('cute', 'flower', 'Flower', 'daisy blossom bloom spring', [fill(around(24, 24, 8, 12.5, (x, y) => circle(x, y, 6.6))), white(circle(24, 24, 6.5)), fill(circle(24, 24, 3))]);
add('cute', 'cloud', 'Cloud', 'sky weather soft dream', [line('M13 37C7 37 4 33 4 29C4 24.5 7 21.5 11.5 21.5C11.5 14.5 16.5 10 22.5 10C27.5 10 31.5 13 33.5 17.5C39.5 16.5 44 21 44 27.5C44 33 40 37 35 37Z')]);
add('cute', 'rainbow', 'Rainbow', 'sky colour arc hope', [line(arc(24, 37, 20, 180, 360) + arc(24, 37, 13.5, 180, 360) + arc(24, 37, 7, 180, 360), 3.6)]);
add('cute', 'sun', 'Sun', 'sunny summer day weather warm', [fill(circle(24, 24, 9.5)), line(rays(24, 24, 8, 15, 21))]);
add('cute', 'moon', 'Moon', 'night sleep crescent', [fill('M31 4A20.5 20.5 0 1 0 44 30A16.5 16.5 0 0 1 31 4z')]);
add('cute', 'butterfly', 'Butterfly', 'insect wings spring garden', [
  fill(place(ROUND, 13.5, 17, [10, 11.5], -20), place(ROUND, 34.5, 17, [10, 11.5], 20), place(ROUND, 15.5, 34, [7.5, 8], 15), place(ROUND, 32.5, 34, [7.5, 8], -15)),
  cut('M24 10V40', 7.5), line('M24 13V38'), line('M24 13C22.5 8 19.5 6 16 5.5M24 13C25.5 8 28.5 6 32 5.5', 2.6),
]);
add('cute', 'bee', 'Bee', 'insect honey buzz garden', [
  white(place(ROUND, 19, 14, [6.5, 9], -28), place(ROUND, 31, 13, [6.5, 9], 22)), line(place(ROUND, 19, 14, [6.5, 9], -28) + place(ROUND, 31, 13, [6.5, 9], 22), 3),
  fill(oval(25, 31, 16, 11), 'M9.5 28L3 31L9.5 34Z'), cut('M20 19V43M29 19V43', 3.4), white(circle(37, 29, 2)),
]);
add('cute', 'ladybug', 'Ladybird', 'ladybug insect luck garden beetle', [
  line('M19 9C18 5 15.5 3.5 13 3.5M29 9C30 5 32.5 3.5 35 3.5', 2.6), fill(circle(24, 12, 7.5), circle(24, 28, 17)),
  cut('M24 12.5V45', 2.6), cut('M7 19.5Q24 12 41 19.5', 2.6), white(circle(15, 26, 3.4), circle(33, 26, 3.4), circle(16, 37, 3), circle(32, 37, 3)),
]);
add('cute', 'mushroom', 'Mushroom', 'toadstool forest fungi autumn', [
  fill('M4 27C4 14 13 5 24 5C35 5 44 14 44 27Z'), white(circle(14.5, 18, 3.6), circle(27, 13, 4), circle(36, 21, 3)),
  line('M18 27V38C18 42 20 44 24 44C28 44 30 42 30 38V27'),
]);
add('cute', 'balloon', 'Balloon', 'party birthday celebrate', [
  fill(oval(24, 19, 14.5, 16.5), 'M21 35L27 35L26 39.5L22 39.5Z'), cut(arc(24, 19, 9, 195, 250), 3), line('M24 40C20 42 28 44 24 46.5', 2.6),
]);
add('cute', 'crown', 'Crown', 'king queen royal best prince', [
  fill('M7 35L4 15L15 25L24 10L33 25L44 15L41 35Z', box(7, 38, 34, 5.5, 1.5), circle(4, 12, 3.3), circle(24, 7, 3.3), circle(44, 12, 3.3)),
]);
add('cute', 'gem', 'Gem', 'diamond jewel precious shiny', [line('M5 18L14 7L34 7L43 18L24 43Z'), line('M5 18H43M17 18L24 42M31 18L24 42M14 7L17 18M34 7L31 18', 3)]);
add('cute', 'ghost', 'Ghost', 'boo halloween spooky', [
  fill('M8 44V22C8 12.5 15 5 24 5C33 5 40 12.5 40 22V44L34.7 38.5L29.3 44L24 38.5L18.7 44L13.3 38.5Z'), white(oval(18, 21, 3.2, 4.2), oval(30, 21, 3.2, 4.2), oval(24, 30.5, 3, 3.6)),
]);
add('cute', 'fish', 'Fish', 'sea water pet aquarium', [fill('M3 24C9 12.5 22 10.5 31.5 17.5L44 9V39L31.5 30.5C22 37.5 9 35.5 3 24Z'), white(circle(12.5, 21.5, 2.6)), cut('M21 17.5Q25 24 21 30.5', 2.6)]);
add('cute', 'bird', 'Bird', 'chick tweet spring animal', [
  fill(circle(27, 27, 15), circle(15, 15, 9), 'M7 13L1 16.5L7.5 19Z', 'M38 20L47 14L45 28Z'), white(circle(13, 13.5, 2.3)), cut('M22 27Q30 25 34 32', 2.8),
  line('M22 41V45.5M30 41.5V45.5', 2.8),
]);
