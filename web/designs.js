import { DROP, HEART, LEAF, ROUND, arc, around, at, box, circle, dot, oval, place, poly, rays, star } from './art.js';

/**
 * The library's little designs, each drawn as art.js's steps into a square of 48 (or its own `size`), bold enough
 * to print 8 mm small: lines 4 wide, gaps no narrower than 3.
 */
export const GROUPS = { cute: 'Cute', food: 'Food', kitchen: 'Drinks and kitchen', lines: 'Lines' };
export const DESIGNS = new Map();
const add = (group, id, name, words, steps, size = [48, 48]) =>
  DESIGNS.set(id, { id, group, name, words, steps: steps.flatMap((step) => (typeof step[0] === 'string' ? [step] : step)), size });

/**
 * Each shape is a step of its own: shapes filled as one path cancel each other out where they overlap, if one runs
 * clockwise and the other does not.
 */
const fill = (...paths) => paths.map((path) => ['f', path]);
const white = (...paths) => paths.map((path) => ['w', path]);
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
  fill(circle(18.5, 29, 2.5), circle(29.5, 29, 2.5), 'M21.5 33L26.5 33L24 36.5Z'),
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
  fill(both('M22 23L7 11C5 9.5 3 10.5 3 13L3 33C3 35.5 5 36.5 7 35Z'), 'M21.5 27L10 43L19.5 40.5L24 33.5L28.5 40.5L38 43L26.5 27Z'),
  cut(box(19, 17, 10, 12, 3.5), 2.6), fill(box(19, 17, 10, 12, 3.5)),
]);
add('cute', 'flower', 'Flower', 'daisy blossom bloom spring', [fill(around(24, 24, 8, 12.5, (x, y) => circle(x, y, 6.6))), white(circle(24, 24, 6.5)), fill(circle(24, 24, 3))]);
add('cute', 'cloud', 'Cloud', 'sky weather soft dream', [line('M13 37C7 37 4 33 4 29C4 24.5 7 21.5 11.5 21.5C11.5 14.5 16.5 10 22.5 10C27.5 10 31.5 13 33.5 17.5C39.5 16.5 44 21 44 27.5C44 33 40 37 35 37Z')]);
add('cute', 'rainbow', 'Rainbow', 'sky colour arc hope', [line(arc(24, 37, 20, 180, 360) + arc(24, 37, 13.5, 180, 360) + arc(24, 37, 7, 180, 360), 3.6)]);
add('cute', 'sun', 'Sun', 'sunny summer day weather warm', [fill(circle(24, 24, 9.5)), line(rays(24, 24, 8, 15, 21))]);
add('cute', 'moon', 'Moon', 'night sleep crescent', [fill('M24.9 4.2A20 20 0 1 0 40.3 32A16 16 0 1 1 24.9 4.2z')]);
add('cute', 'butterfly', 'Butterfly', 'insect wings spring garden', [
  fill(both(place(ROUND, 13, 20, [9.5, 10], -18)), both(place(ROUND, 15, 35.5, [7, 7.5], 12))),
  cut('M24 9V44', 10), line('M24 14V40'), line(both('M24 14C23 9 20 5.5 16 4.5'), 2.6),
]);
add('cute', 'bee', 'Bee', 'insect honey buzz garden', [
  white(both(place(ROUND, 9, 24, [8, 5], 28))), line(both(place(ROUND, 9, 24, [8, 5], 28)), 3),
  fill(oval(24, 30, 10, 14), circle(24, 12.5, 6.2)), cut('M12 26H36M12 33.5H36', 3.2), line(both('M21.5 8C20.5 5 18.5 3.5 16 3.5'), 2.6),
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
  fill('M8 40C9 34 10 29 10 22C10 12 16 5 24 5C32 5 38 12 38 22C38 30 39 35 45 38C41 42.5 33 42.5 29 39C27 42.5 22 43 19 40C16 43.5 10.5 43.5 8 40Z'),
  white(oval(19, 19, 2.9, 3.9), oval(29, 19, 2.9, 3.9)), cut(arc(24, 25, 5.5, 35, 145), 2.8),
]);
add('cute', 'fish', 'Fish', 'sea water pet aquarium', [fill('M3 24C9 12.5 22 10.5 31.5 17.5L44 9V39L31.5 30.5C22 37.5 9 35.5 3 24Z'), white(circle(12.5, 21.5, 2.6)), cut('M21 17.5Q25 24 21 30.5', 2.6)]);
add('cute', 'bird', 'Bird', 'chick tweet spring animal', [
  fill(circle(27, 28, 15), circle(15, 15, 9), 'M7.5 12.5L1.5 16L8 19.5Z', 'M36 18L47 12L46 28L38 30Z'), white(circle(13, 13.5, 2.3)), cut('M20.5 27Q26 35.5 32 29', 2.8),
  line('M23 42V46M31 42V46', 2.8),
]);

add('food', 'apple', 'Apple', 'fruit orchard healthy', [
  fill('M24 15C20 10.5 8 10.5 8 24C8 36 16 44 21 44C22.5 44 23 43 24 43C25 43 25.5 44 27 44C32 44 40 36 40 24C40 10.5 28 10.5 24 15Z', place(LEAF, 26.5, 9.5, 11, -22)),
  line('M24 15C24 11 24.5 8 26 5.5', 3),
]);
add('food', 'pear', 'Pear', 'fruit orchard', [
  fill('M24 9C28 9 30 13 30 17.5C30 22.5 38 26 38 34C38 41 32 44 24 44C16 44 10 41 10 34C10 26 18 22.5 18 17.5C18 13 20 9 24 9Z', place(LEAF, 25, 6.5, 10, -12)),
  line('M24 9V4', 3),
]);
add('food', 'cherry', 'Cherries', 'fruit berry sweet jam', [
  fill(circle(13, 35, 9), circle(34, 36.5, 9), place(LEAF, 31, 5.5, 13, 28)), white(circle(10, 32, 2.1), circle(31, 33.5, 2.1)),
  line('M13.5 27C14 17 21 9 31 5.5M34 28C34.5 19 33.5 12 31 5.5', 3),
]);
add('food', 'strawberry', 'Strawberry', 'fruit berry sweet jam summer', [
  fill('M24 45C16 41 7 31 7 22C7 16 12 13 17 14C20 14.6 22 16 24 16C26 16 28 14.6 31 14C36 13 41 16 41 22C41 31 32 41 24 45Z', 'M24 16L13 7L21.5 9.5L24 3L26.5 9.5L35 7Z'),
  white(circle(16, 23.5, 1.7), circle(24, 23.5, 1.7), circle(32, 23.5, 1.7), circle(20, 30.5, 1.7), circle(28, 30.5, 1.7), circle(24, 37.5, 1.7)),
]);
add('food', 'lemon', 'Lemon', 'citrus fruit sour juice', [
  fill(place('M-1 0C-.82 -.08 -.74 -.64 0 -.64C.74 -.64 .82 -.08 1 0C.82 .08 .74 .64 0 .64C-.74 .64 -.82 .08 -1 0Z', 24, 24, 22, -32)), cut(arc(24, 24, 9.5, 205, 262), 2.8),
]);
add('food', 'citrus', 'Citrus slice', 'orange lemon lime juice fruit', [line(circle(24, 24, 20)), line(rays(24, 24, 8, 4, 14), 3)]);
add('food', 'grapes', 'Grapes', 'fruit wine vine bunch', [
  fill(...[[12.8, 17], [24, 17], [35.2, 17], [18.4, 26.7], [29.6, 26.7], [24, 36.4]].map(([x, y]) => circle(x, y, 4.8))), line('M24 11V5M24 7C27 4 31 4 34.5 6', 3),
]);
add('food', 'carrot', 'Carrot', 'vegetable root garden', [
  fill('M30.5 14.5C34.5 18.5 33 23.5 29 27.5L9.5 44C7 46 3.5 42.5 5.5 40L21 19.5C24.5 15 27.5 12 30.5 14.5Z'), cut('M21.5 23.5L26 28M15 31.5L19.5 36', 2.6),
  line('M31.5 15.5C33 10.5 35.5 7 39 4M32.5 16.5C37 13.5 41 12.5 45 12.5M32 16C36 11 40 8 44 6.5', 3.2),
]);
add('food', 'chili', 'Chilli', 'pepper hot spicy', [
  fill('M13 13C22 11 33 14 37 24C40 32 38 40 33 45C33 39 30 34 25 31C18 27 11 24 10 18C9.6 15.5 10.5 13.6 13 13Z'), cut('M21 17.5C27 18.5 31 22 32.5 28', 2.6),
  line('M13 12.5C13 9 11 6 7.5 4.5', 3.8),
]);
add('food', 'tomato', 'Tomato', 'vegetable salad sauce', [fill(oval(24, 28, 18.5, 15.5)), white(star(24, 16.5, 5, 10, 3.6)), line('M24 15V8', 3.6)]);
add('food', 'wheat', 'Wheat', 'grain cereal flour bread gluten', [
  line('M24 46V16', 3), fill(...[38, 29.5, 21].flatMap((y) => [place(LEAF, 24, y, 11.5, -128), place(LEAF, 24, y, 11.5, -52)]), place(LEAF, 24, 14.5, 12, -90)),
]);
add('food', 'bread', 'Bread', 'loaf bakery baked toast', [
  fill('M6 20C6 13 11 10 17 10H31C37 10 42 13 42 20C42 23 40 25 38 26V38C38 40 37 41 35 41H13C11 41 10 40 10 38V26C8 25 6 23 6 20Z'), cut('M16.5 15L19.5 21M23 15L26 21M29.5 15L32.5 21', 2.8),
]);
add('food', 'cheese', 'Cheese', 'dairy wedge', [
  line('M5 29L31 10C38 11 43 16 44 23V40H5Z'), line('M5 29H44', 3), fill(circle(15, 35, 2.6), circle(27, 34.5, 3.2), circle(37.5, 35.5, 2.2), circle(31, 20.5, 2.6)),
]);
add('food', 'egg', 'Fried egg', 'breakfast eggs', [
  line('M24 6C32 5 36 11 41 15C46 19 44 28 40 32C36 36 36 43 27 43C20 43 17 38 11 37C4 36 3 27 6 21C9 15 14 7 24 6Z'), fill(circle(24, 24, 8.5)), cut(arc(24, 24, 4.6, 195, 255), 2.4),
]);
add('food', 'drumstick', 'Drumstick', 'chicken meat poultry', [
  fill(place(ROUND, 19, 19, [12, 15.5], -42), circle(41, 37, 3.8), circle(37, 41.5, 3.8)), line('M28 30L38 39.5', 5.5),
]);
add('food', 'pizza', 'Pizza', 'slice italian', [line('M24 43L8 13C18 7.5 30 7.5 40 13Z'), fill(circle(19, 19, 3.2), circle(29, 20, 3.2), circle(24, 29, 3))]);
add('food', 'burger', 'Burger', 'sandwich fast food', [
  fill('M6 20C6 11.5 14 6.5 24 6.5C34 6.5 42 11.5 42 20Z', box(5, 28.5, 38, 6.5, 3.2), 'M6 38.5H42V40C42 42.5 40 44.5 37.5 44.5H10.5C8 44.5 6 42.5 6 40Z'),
  line('M6 24Q10.5 27 15 24Q19.5 27 24 24Q28.5 27 33 24Q37.5 27 42 24', 2.8),
]);
add('food', 'cupcake', 'Cupcake', 'muffin cake bake sweet', [
  fill('M8 26C8 21 12 19 15 19C15 14 19 11 24 11C29 11 33 14 33 19C36 19 40 21 40 26Z', circle(24, 7, 3.6)), line('M11 30L15 44H33L37 30Z'), line('M20.5 31L21.3 43M27.5 31L26.7 43', 2.6),
]);
add('food', 'cake', 'Cake', 'birthday candle party bake', [
  fill(box(7, 26, 34, 18, 3), place(DROP, 24, 8.5, 4.4)), cut('M7 33Q11.25 37.5 15.5 33Q19.75 37.5 24 33Q28.25 37.5 32.5 33Q36.75 37.5 41 33', 2.8), line('M24 26V16'),
]);
add('food', 'cookie', 'Cookie', 'biscuit bake sweet', [
  line(circle(24, 24, 20)), fill(circle(16, 17, 2.9), circle(28, 14, 2.9), circle(33.5, 25, 2.9), circle(20.5, 27, 2.9), circle(28.5, 34.5, 2.9), circle(14.5, 34, 2.9)),
]);
add('food', 'candy', 'Sweet', 'candy bonbon sugar treat', [fill(circle(24, 24, 10.5), both('M14.5 24L3.5 14L7 24L3.5 34Z')), cut(arc(24, 24, 6, 200, 255), 2.6)]);
add('food', 'ice-cream', 'Ice cream', 'cone dessert summer frozen', [
  fill('M12 24L24 46L36 24Z'), cut('M17.5 30L27 39.5M30.5 30L21 39.5', 2.2), fill(circle(24, 16, 12.5)),
  cut('M11.5 24.5Q15.6 28.5 19.7 24.5Q23.8 28.5 28 24.5Q32.2 28.5 36.5 24.5', 2.6), cut(arc(24, 16, 8, 200, 250), 2.6),
]);
add('food', 'lollipop', 'Lollipop', 'candy sweet sucker', [line(circle(24, 17, 13)), line(arc(24, 17, 6.5, 0, 270), 3), line('M24 30V46', 3.6)]);

add('kitchen', 'jar', 'Jar', 'jam preserve pickle honey glass', [fill(box(12, 5, 24, 7, 2)), line(box(9, 15, 30, 29, 6)), line(box(15.5, 23, 17, 12, 1.5), 3)]);
add('kitchen', 'bottle', 'Bottle', 'drink sauce oil juice', [
  line('M20 4H28V14C28 17 33 19 33 24V41C33 43 32 44 30 44H18C16 44 15 43 15 41V24C15 19 20 17 20 14Z'), line('M15 28H33M15 36H33', 3),
]);
add('kitchen', 'wine', 'Wine glass', 'drink red white', [
  line('M12 5H36C36.5 13 34 23 24 24C14 23 11.5 13 12 5Z'), fill('M13.5 14H34.5C33.5 19 30 22.5 24 22.5C18 22.5 14.5 19 13.5 14Z'), line('M24 24V42M15 43.5H33'),
]);
add('kitchen', 'beer', 'Beer', 'mug drink pub', [
  line(box(8, 14, 24, 30, 3)), line('M32 19H37C40 19 42 21 42 24V31C42 34 40 36 37 36H32'), fill('M6 15C5 10 9 7 13 8C15 4.5 20 4.5 22 7C25 4.5 30 5.5 31 9C34 9 35.5 12 34 15Z'),
  line('M16 22V37M24 22V37', 2.8),
]);
add('kitchen', 'coffee', 'Coffee', 'cup tea hot drink mug', [
  line('M8 20H34V32C34 38 29 42 21 42C13 42 8 38 8 32Z'), line('M34 23.5H37C40.5 23.5 42.5 25.5 42.5 28.5C42.5 31.5 40.5 33.5 37 33.5H34', 3.6),
  line('M15 14C13 11 17 9 15 5M24 14C22 11 26 9 24 5', 3),
]);
add('kitchen', 'cocktail', 'Cocktail', 'drink bar party glass', [line('M7 8H41L24 26Z'), line('M24 26V42M15 43.5H33'), fill(circle(31, 13.5, 3.2)), line('M31 13L39 3.5', 2.6)]);
add('kitchen', 'pot', 'Pot', 'cooking soup stew pan', [line(box(8, 21, 32, 22, 4)), line('M6 19.5H42M8 28H3M40 28H45'), fill(circle(24, 14, 3.6))]);
add('kitchen', 'chef', 'Chef hat', 'cook kitchen baker', [
  line('M13 30C7 30 4 26 4 21C4 16 8 13 13 13C14 8 19 5 24 5C29 5 34 8 35 13C40 13 44 16 44 21C44 26 41 30 35 30V42H13Z'), line('M13 36H35', 3),
]);
add('kitchen', 'cutlery', 'Knife and fork', 'eat meal restaurant dinner', [line('M14 5V44M8 5V15C8 19 10.5 21 14 21C17.5 21 20 19 20 15V5', 3.6), fill('M30 4C36 7.5 39 15 39 26H34.5V44.5H30Z')]);
add('kitchen', 'salt', 'Shaker', 'salt pepper spice seasoning', [
  fill('M16 14C16 8 19.5 5 24 5C28.5 5 32 8 32 14Z'), white(circle(20.5, 10.5, 1.5), circle(27.5, 10.5, 1.5), circle(24, 8, 1.5)), line('M16 18H32L35 44H13Z'),
]);
