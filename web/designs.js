import { DROP, HEART, LEAF, ROUND, arc, around, at, box, circle, dot, oval, place, poly, rays, star } from './art.js';

/**
 * The library's little designs, each drawn as art.js's steps into a square of 48 (or its own `size`), bold enough
 * to print 8 mm small: lines 4 wide, gaps no narrower than 3.
 */
export const GROUPS = {
  cute: 'Cute', food: 'Food', kitchen: 'Kitchen', home: 'Home', garden: 'Plants', gifts: 'Handmade', post: 'Post', signs: 'Signs', cool: 'Cool',
  seasons: 'Seasons', lines: 'Lines',
};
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
/** An even shape of `count` corners, the first on top. */
const sides = (cx, cy, count, r) => poly(...Array.from({ length: count }, (_, i) => at(cx, cy, r, -90 + (i * 360) / count)));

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

add('kitchen', 'honey', 'Honeycomb', 'honey bee sweet spread', [line(sides(15.3, 15, 6, 9.5) + sides(32.7, 15, 6, 9.5) + sides(24, 30, 6, 9.5), 3.2)]);
add('kitchen', 'whisk', 'Whisk', 'bake baking mix homemade cooking', [
  line('M24 4V15', 6), line('M24 16C5 22 6 40 24 44C42 40 43 22 24 16M24 16C16 24 16 38 24 44C32 38 32 24 24 16M24 16V44', 3),
]);
add('kitchen', 'spoon', 'Spoon', 'wooden cooking stir soup', [fill(oval(24, 13.5, 8.5, 10.5)), line('M24 22V44', 4.6)]);
add('kitchen', 'teapot', 'Teapot', 'tea hot drink herbal', [
  fill(oval(23, 30, 15, 12), circle(23, 13, 3)), line('M35 27L45 17', 4.6), line(arc(9, 29, 6.5, 95, 265), 3.4), white(box(11, 19.5, 24, 2.4)),
]);
add('kitchen', 'milk', 'Milk', 'carton dairy cream drink', [line('M13 17L24 6L35 17V43H13Z'), line('M13 17H35', 3), fill(place(DROP, 24, 30.5, 5.5))]);
add('kitchen', 'mortar', 'Mortar', 'spices spice herbs grind pestle seasoning', [
  fill('M7 21H41C41 33 34 40 24 40C14 40 7 33 7 21Z'), fill(box(16, 40, 16, 4.5, 1.5)), line('M29 18L40 4', 5.5),
]);
add('kitchen', 'tin', 'Tin', 'can canned preserved tinned food', [line(box(11, 7, 26, 34, 3)), line('M11 15H37M11 33H37', 3)]);
add('kitchen', 'glass', 'Glass', 'juice water drink smoothie lemonade straw', [line('M12 8H36L32 43H16Z'), line('M14.5 22H33.5', 3), line('M27 21L33 3', 3)]);

add('home', 'house', 'House', 'home building address', [fill(poly([24, 4], [45, 22], [40, 22], [40, 43], [8, 43], [8, 22], [3, 22])), white(box(20, 28, 8, 15))]);
add('home', 'key', 'Key', 'keys lock door spare', [line(circle(13, 24, 8)), line('M21 24H44M37 24V31M43.5 24V30')]);
add('home', 'storage', 'Storage box', 'box crate container stuff attic cellar', [fill(box(3, 9, 42, 9, 2)), line(box(7, 18, 34, 24, 2)), line('M19 29H29')]);
add('home', 'book', 'Book', 'books reading school notebook', [line(box(8, 6, 32, 36, 3)), line('M15.5 6V42', 3), line('M22 16H33M22 23H33', 3)]);
add('home', 'papers', 'Papers', 'documents paper file letters bills office', [line('M10 5H28L38 15V43H10Z'), line('M28 5V15H38', 3), line('M16 25H32M16 33H32', 3)]);
add('home', 'wrench', 'Wrench', 'tools tool spanner repair garage', [line('M11 37L30 18', 7), fill(circle(34, 14, 10)), cut('M36 12L46 2', 6.5)]);
add('home', 'hammer', 'Hammer', 'tools tool nails workshop repair', [line('M24 19V43', 6), fill(box(8, 6, 32, 12, 3))]);
add('home', 'scissors', 'Scissors', 'cut craft sewing office', [
  line(circle(13, 37, 6)), line(circle(35, 37, 6)), fill(poly([17.5, 32.5], [21.5, 35], [35.5, 5]), poly([30.5, 32.5], [26.5, 35], [12.5, 5])),
]);
add('home', 'bulb', 'Light bulb', 'lamp light idea electric', [line(circle(24, 19, 13)), fill(box(18, 33, 12, 5, 1.5), box(20, 40, 8, 4, 1.5)), line('M20 20L24 26L28 20', 3)]);
add('home', 'plug', 'Plug', 'power cable charger electric socket', [fill(box(14, 16, 20, 16, 4)), line('M19 16V6M29 16V6'), line('M24 32V44')]);
add('home', 'battery', 'Battery', 'batteries power charge', [line(box(5, 14, 34, 20, 3)), fill(box(40, 19, 4, 10, 1), box(10, 19, 6, 10), box(19, 19, 6, 10))]);
add('home', 'shirt', 'Shirt', 'clothes clothing laundry wardrobe', [
  fill(poly([16, 6], [20, 9.5], [28, 9.5], [32, 6], [45, 14], [40, 23], [35, 20], [35, 43], [13, 43], [13, 20], [8, 23], [3, 14])),
]);
add('home', 'pill', 'Pill', 'medicine tablets pharmacy vitamins', [line('M14 34L34 14', 15), cut('M13.5 34.5L21.5 26.5', 8)]);
add('home', 'first-aid', 'First aid', 'plasters bandage medicine emergency kit', [
  line(box(5, 13, 38, 29, 4)), line('M18 13V8H30V13', 3.4), fill(box(21, 19, 6, 17), box(15.5, 24.5, 17, 6)),
]);
add('home', 'pencil', 'Pencil', 'pens school office drawing write', [['l', 'M13 35L35 13', 9], fill(poly([6, 42], [9.8, 31.8], [16.2, 38.2])), cut('M27.5 13.5L34.5 20.5', 2.2)]);
add('home', 'snowflake', 'Snowflake', 'freezer frozen cold ice winter snow', [
  line(rays(24, 24, 6, 0, 21) + around(24, 24, 6, 12, (x, y, turn) => `M${at(x, y, 6.5, turn - 45)}L${x} ${y}L${at(x, y, 6.5, turn + 45)}`), 3.4),
]);
add('home', 'camera', 'Camera', 'photos photo pictures', [fill(box(4, 13, 40, 27, 4), box(16, 8, 16, 7, 2)), white(circle(24, 26.5, 8.5)), fill(circle(24, 26.5, 5))]);
add('home', 'music', 'Music', 'note song audio records', [fill(oval(13, 36, 6.5, 5), oval(34, 32, 6.5, 5)), line('M17.5 35V10L38.5 6V31M17.5 16L38.5 12')]);
add('home', 'bucket', 'Bucket', 'cleaning clean mop wash', [line('M9 19H39L35 42H13Z'), line(arc(24, 19, 15, 180, 360), 3)]);
add('home', 'car', 'Car', 'garage vehicle auto keys', [
  fill('M5 31V24C5 22 6 21 8 21L13 12C14 10 15 9.5 17 9.5H31C33 9.5 34 10 35 12L40 21C42 21 43 22 43 24V31Z'),
  white(poly([16.5, 13], [22.5, 13], [22.5, 20], [13, 20]), poly([25.5, 13], [31.5, 13], [35, 20], [25.5, 20]), circle(14, 31, 6.5), circle(34, 31, 6.5)),
  fill(circle(14, 31, 4.5), circle(34, 31, 4.5)),
]);

add('garden', 'leaf', 'Leaf', 'plant green nature vegan autumn', [fill(place(LEAF, 7, 41, [50, 46], -45)), cut('M13 35L33 15', 2.6), line('M4 44L9 39')]);
add('garden', 'sprout', 'Sprout', 'seedling grow plant seeds new', [line('M24 44V23'), fill(place(LEAF, 24, 25, 19, -150), place(LEAF, 24, 25, 19, -30)), line('M12 44H36')]);
add('garden', 'plant', 'Pot plant', 'houseplant flowerpot indoor', [
  fill(place(LEAF, 24, 25, 21, -90), place(LEAF, 24, 25, 19, -142), place(LEAF, 24, 25, 19, -38)), fill(box(11, 24, 26, 6, 1.5), poly([13, 29], [35, 29], [32, 44], [16, 44])),
]);
add('garden', 'tulip', 'Tulip', 'flower spring bulb bloom', [
  line('M24 45V25'), fill(place(LEAF, 24, 43, 17, -145), place(LEAF, 24, 43, 17, -35)), fill('M13 8L18.5 13L24 6L29.5 13L35 8V17C35 23 30 27 24 27C18 27 13 23 13 17Z'),
]);
add('garden', 'tree', 'Tree', 'wood forest garden nature', [fill(circle(24, 13, 10), circle(15, 22, 9.5), circle(33, 22, 9.5), box(21, 28, 6, 17, 1))]);
add('garden', 'cactus', 'Cactus', 'succulent desert plant', [line('M24 44V11', 9), line('M11 19V26Q11 31 16 31H24', 5.5), line('M37 14V21Q37 26 32 26H24', 5.5), line('M10 44H38')]);
add('garden', 'watering-can', 'Watering can', 'water garden plants care', [fill(box(12, 20, 22, 22, 3)), line('M34 36L44 21'), line('M40 17L47 23'), line(arc(12, 30, 8, 90, 270))]);
add('garden', 'drop', 'Drop', 'water liquid oil rain wet', [fill(place(DROP, 24, 25, 20)), cut(arc(24, 30, 9, 100, 160), 2.6)]);
add('garden', 'herb', 'Herbs', 'basil mint parsley sprig tea spice', [
  line('M24 45V10', 3), fill(...[38, 28, 18].flatMap((y) => [place(LEAF, 24, y, 13, -150), place(LEAF, 24, y, 13, -30)]), place(LEAF, 24, 13, 11, -90)),
]);
add('garden', 'seeds', 'Seeds', 'seed packet sow grow', [line(box(11, 6, 26, 36, 2)), line('M11 14H37', 3), line('M24 36V25', 3), fill(place(LEAF, 24, 27, 9.5, -150), place(LEAF, 24, 27, 9.5, -30))]);
add('garden', 'clover', 'Clover', 'luck lucky shamrock', [
  line('M27 24Q32 36 40 44', 3.4), fill(around(24, 21, 4, 10.5, (x, y, turn) => place(HEART, x, y, 7.5, turn + 90)), circle(24, 21, 4.5)),
]);

add('gifts', 'gift', 'Gift', 'present birthday christmas parcel wrapped', [
  fill(box(7, 22, 34, 22, 2), box(4, 13, 40, 8, 2)), white(box(21.5, 13, 5, 31)), line(both('M24 13C14 13 10 4 16 4C20 4 23 9 24 13'), 3.4),
]);
add('gifts', 'gift-tag', 'Gift tag', 'for you from label present', [fill(poly([4, 24], [16, 8], [44, 8], [44, 40], [16, 40])), white(circle(13.5, 24, 3), place(HEART, 31, 24.5, 8))]);
add('gifts', 'rosette', 'Rosette', 'award prize best winner quality', [
  fill(both('M15 27L23 31L19 46L15.5 40L10 43Z')), fill(star(24, 18, 12, 15.5, 12.5)), white(star(24, 18, 5, 8, 3.5)),
]);
add('gifts', 'yarn', 'Yarn', 'wool knitting crochet knit', [line(circle(22, 24, 16)), line('M9 17Q22 22 31 9M7 27Q24 30 37 18M12 36Q26 36 38 26', 3), line('M33 37Q40 44 46 40', 3)]);
add('gifts', 'button', 'Button', 'sewing sew clothes haberdashery', [line(circle(24, 24, 18)), fill(circle(19, 19, 3), circle(29, 19, 3), circle(19, 29, 3), circle(29, 29, 3))]);
add('gifts', 'spool', 'Thread', 'sewing sew spool needle', [fill(box(10, 6, 28, 7, 2), box(10, 35, 28, 7, 2)), line(box(15, 13, 18, 22), 3), line('M15 20H33M15 27H33', 3)]);
add('gifts', 'candle', 'Candle', 'wax scented light cosy', [fill(box(15, 22, 18, 22, 2), place(DROP, 24, 9.5, 7)), line('M24 17V22', 2.4), line('M8 44H40')]);
add('gifts', 'soap', 'Soap', 'bath bubbles wash handmade clean', [line(box(5, 23, 30, 19, 6)), line(circle(37, 13, 6), 3), line(circle(24, 10, 3.5), 3), fill(circle(43, 26, 2.2))]);
add('gifts', 'handmade', 'Handmade', 'made with love sewn stitched craft', [
  line(circle(24, 24, 20)), line(Array.from({ length: 10 }, (_, i) => arc(24, 24, 14.5, i * 36, i * 36 + 19)).join(''), 2.6), fill(place(HEART, 24, 24.5, 7.5)),
]);
add('gifts', 'palette', 'Palette', 'paint art craft colours painting', [fill(oval(24, 25, 20, 16)), white(circle(13, 23, 3), circle(21, 15.5, 3), circle(31, 17, 3), circle(32, 31, 4.5))]);
add('gifts', 'brush', 'Brush', 'paint painting art craft', [line('M40 8L22 26', 5), fill(place(DROP, 14, 34, 8, -135))]);

add('post', 'parcel', 'Parcel', 'box package delivery shipping send', [line(box(6, 12, 36, 30, 2)), fill(box(21, 12, 6, 12)), line('M6 24H42', 3)]);
add('post', 'fragile', 'Fragile', 'glass breakable careful handle with care', [
  line('M14 5H34C34 5 35 22 24 24C13 22 14 5 14 5Z'), line('M24 24V41M15 42H33'), line('M27 6L22 11.5L26 16', 2.6),
]);
add('post', 'way-up', 'This way up', 'top arrows upright side up', [fill(poly([16, 5], [24, 17], [8, 17]), poly([32, 5], [40, 17], [24, 17])), ['l', 'M16 16V36M32 16V36', 5], line('M8 42H40')]);
add('post', 'umbrella', 'Umbrella', 'keep dry rain wet weather', [fill('M4 24C4 12 13 5 24 5C35 5 44 12 44 24Z'), line('M24 24V39Q24 44 19.5 44Q16 44 16 40', 3.4)]);
add('post', 'warning', 'Warning', 'caution attention danger careful', [line(poly([24, 6], [44, 41], [4, 41]), 4.4), line('M24 19V29', 4.4), fill(circle(24, 35, 2.6))]);
add('post', 'no', 'No', 'forbidden not do not stop prohibited', [line(circle(24, 24, 19), 4.6), line('M10.5 10.5L37.5 37.5', 4.6)]);
add('post', 'flame', 'Flame', 'fire hot flammable burn spicy', [
  fill('M24 3C26 12 38 17 38 30C38 39 32 45 24 45C16 45 10 39 10 30C10 24 13 20 16 17C17 21 19 23 21 23C20 15 21 8 24 3Z'),
  white('M24 28C27 31 29 34 29 37C29 40 27 42 24 42C21 42 19 40 19 37C19 34 21 31 24 28Z'),
]);
add('post', 'thermometer', 'Thermometer', 'temperature keep cool cold warm fever', [
  fill(circle(22, 37, 8.5)), line('M22 8V34', 10), cut('M22 9V29', 4.4), line('M32 11H38M32 18H38M32 25H38', 3),
]);
add('post', 'recycle', 'Recycle', 'recycling reuse waste eco arrows', [
  line([0, 120, 240].map((from) => arc(24, 24, 15, from - 90, from - 15)).join(''), 4.4),
  fill(...[0, 120, 240].map((from) => poly(at(24, 24, 8.5, from - 15), at(24, 24, 21.5, from - 15), at(24, 24, 15, from + 12)))),
]);
add('post', 'bin', 'Bin', 'waste rubbish trash dispose', [line('M11 16H37L34 43H14Z'), line('M7 12H41'), line('M19 12V7H29V12', 3.4), line('M20 23V36M28 23V36', 3)]);
add('post', 'truck', 'Truck', 'delivery van shipping transport moving', [
  fill(box(3, 12, 26, 22, 2), 'M31 19H39L45 26V34H31Z'), white(circle(12, 36, 6.5), circle(36, 36, 6.5)), fill(circle(12, 36, 4.5), circle(36, 36, 4.5)),
]);
add('post', 'paper-plane', 'Paper plane', 'send airmail message fly post', [fill(poly([4, 22], [44, 5], [30, 43], [22, 28])), cut('M22 28L44 5', 2.4)]);
add('post', 'envelope', 'Envelope', 'letter mail post card', [line(box(5, 11, 38, 27, 3)), line('M7 14L24 27L41 14', 3.4)]);
add('post', 'pin', 'Pin', 'place address location map', [fill('M24 45C16 34 9 27 9 19C9 10 16 4 24 4C32 4 39 10 39 19C39 27 32 34 24 45Z'), white(circle(24, 19, 6))]);
add('post', 'weight', 'Heavy', 'weight kilo load lift', [fill(poly([13, 18], [35, 18], [42, 43], [6, 43])), line(circle(24, 12, 6))]);
add('post', 'phone', 'Phone', 'mobile call contact number', [line(box(13, 4, 22, 40, 4)), fill(circle(24, 37.5, 2.2))]);

add('signs', 'check', 'Tick', 'check yes done ok good', [line('M8 26L19 37L40 12', 7)]);
add('signs', 'cross', 'Cross', 'no wrong delete empty x', [line('M11 11L37 37M37 11L11 37', 7)]);
add('signs', 'checkbox', 'Ticked box', 'check done list todo', [line(box(7, 7, 34, 34, 5)), line('M15 25L22 32L34 16', 5)]);
add('signs', 'plus', 'Plus', 'add more extra and', [line('M24 9V39M9 24H39', 7)]);
add('signs', 'arrow', 'Arrow', 'direction this way here pointer', [['l', 'M5 24H30', 8], fill(poly([27, 8], [45, 24], [27, 40]))]);
add('signs', 'arrow-turn', 'Arrow back', 'return turn reply back', [line('M38 40V24Q38 14 28 14H12', 5), fill(poly([14, 4], [14, 24], [3, 14]))]);
add('signs', 'info', 'Info', 'information note hint about', [line(circle(24, 24, 19)), fill(circle(24, 14.5, 2.8)), line('M24 22V34', 4.6)]);
add('signs', 'question', 'Question', 'what unknown ask help', [line(circle(24, 24, 19)), line('M18.5 19C18.5 12 29.5 12 29.5 19C29.5 23 24 23.5 24 28'), fill(circle(24, 34.5, 2.6))]);
add('signs', 'calendar', 'Calendar', 'date day month made on', [
  line(box(6, 9, 36, 33, 4)), fill(box(6, 9, 36, 10, 3)), line('M15 5V12M33 5V12'),
  fill(box(13, 25, 6, 5, 1), box(21, 25, 6, 5, 1), box(29, 25, 6, 5, 1), box(13, 33, 6, 5, 1), box(21, 33, 6, 5, 1)),
]);
add('signs', 'clock', 'Clock', 'time hour when timer', [line(circle(24, 24, 19)), line('M24 12V24L32 29')]);
add('signs', 'hourglass', 'Hourglass', 'best before use by expires time', [
  line('M11 6H37M11 42H37'), line('M14 6C14 16 21 20 24 24C27 20 34 16 34 6M14 42C14 32 21 28 24 24C27 28 34 32 34 42', 3.4), fill(poly([17.5, 40], [30.5, 40], [24, 31])),
]);
add('signs', 'price-tag', 'Price tag', 'price sale cost shop', [line('M5 8Q5 5 8 5H23L44 26L26 44L5 23Z'), fill(circle(14.5, 14.5, 3.4))]);
add('signs', 'percent', 'Percent', 'sale discount offer reduced price', [fill(star(24, 24, 12, 22, 17.5)), cut('M17 31L31 17', 3), white(circle(17.5, 18, 3.6), circle(30.5, 30, 3.6))]);
add('signs', 'burst', 'Burst', 'new price offer star badge', [line(star(24, 24, 12, 21, 16.5), 3.4)]);
add('signs', 'coin', 'Coin', 'money price cash pay', [line(circle(24, 24, 19)), line('M24 15V33', 5)]);
add('signs', 'basket', 'Basket', 'shop shopping market buy', [line('M6 20H42L37 42H11Z'), line('M14 20L21 6M34 20L27 6', 3.4), line('M18.5 27V35M24 27V35M29.5 27V35', 3)]);
add('signs', 'cart', 'Trolley', 'cart shop shopping buy', [line('M4 8H10L15 30H37L41 14H12', 3.4), fill(circle(18, 38, 3.4), circle(34, 38, 3.4))]);
add('signs', 'bell', 'Bell', 'ring alarm reminder notice', [
  fill('M24 6C15 6 12 13 12 22C12 30 9 33 6 36H42C39 33 36 30 36 22C36 13 33 6 24 6Z', circle(24, 41, 3.6), circle(24, 5.5, 2.8)),
]);
add('signs', 'lock', 'Lock', 'private secret password safe closed', [fill(box(9, 21, 30, 23, 4)), line('M15 21V15C15 3 33 3 33 15V21', 4.6), white(circle(24, 30, 3.2)), cut('M24 31V37', 2.6)]);
add('signs', 'wifi', 'Wi-Fi', 'wifi wlan internet network password', [line(arc(24, 36, 26, 225, 315)), line(arc(24, 36, 17, 225, 315)), line(arc(24, 36, 8.5, 225, 315)), fill(circle(24, 36.5, 3.2))]);
add('signs', 'speech', 'Speech bubble', 'say message note talk', [line('M10 7H38Q43 7 43 12V28Q43 33 38 33H24L14 42V33H10Q5 33 5 28V12Q5 7 10 7Z')]);
add('signs', 'ring', 'Ring', 'circle round number empty', [line(circle(24, 24, 20))]);
add('signs', 'banner', 'Banner', 'ribbon title name scroll', [line('M16 10H4L10 18.5L4 27H22V24M80 10H92L86 18.5L92 27H74V24', 3), line(box(16, 4, 64, 20), 3)], [96, 31]);

add('cool', 'bolt', 'Lightning', 'flash electric power energy voltage', [fill(poly([28, 3], [9, 27], [22, 27], [18, 45], [39, 19], [26, 19]))]);
add('cool', 'skull', 'Skull', 'poison danger pirate toxic', [
  fill('M24 4C13 4 6 12 6 22C6 28 9 32 13 34V41H35V34C39 32 42 28 42 22C42 12 35 4 24 4Z'),
  white(circle(16.5, 22, 5), circle(31.5, 22, 5), poly([24, 27], [26.5, 32], [21.5, 32])), cut('M19.5 37V42M24 37V42M28.5 37V42', 2.2),
]);
add('cool', 'sunglasses', 'Sunglasses', 'shades summer holiday', [fill(both('M4 18L21 18L21 25C21 31 17 34 12.5 34C8 34 4 31 4 25Z')), line('M21 20H27', 3.4), line('M4 19L2 14M44 19L46 14', 3)]);
add('cool', 'rocket', 'Rocket', 'space launch fast start', [
  fill('M24 3C31 9 33 18 33 30H15C15 18 17 9 24 3Z', poly([15, 24], [7, 36], [15, 34]), poly([33, 24], [41, 36], [33, 34]), poly([19, 33], [29, 33], [24, 46])), white(circle(24, 17, 4)),
]);
add('cool', 'gamepad', 'Gamepad', 'games gaming controller play console', [
  fill('M12 14H36C42 14 45 20 46 30C47 38 41 41 37 36L33 31H15L11 36C7 41 1 38 2 30C3 20 6 14 12 14Z'), cut('M11 22.5H19M15 18.5V26.5', 3), white(circle(31, 25, 2.5), circle(37, 20.5, 2.5)),
]);
add('cool', 'headphones', 'Headphones', 'music audio sound listen', [line(arc(24, 26, 17, 180, 360), 4.4), fill(box(4, 25, 9, 16, 3), box(35, 25, 9, 16, 3))]);
add('cool', 'planet', 'Planet', 'space saturn science', [
  line(place(ROUND, 24, 24, [22, 5.5], -20), 3), fill(circle(24, 24, 12.5)),
  cut(place('M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0', 24, 24, [22, 5.5], -20), 7), line(place('M1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0', 24, 24, [22, 5.5], -20), 3),
]);
add('cool', 'anchor', 'Anchor', 'sea boat ship sailing harbour', [
  line(circle(24, 9, 4.5), 3.4), line('M24 14V42M15 21H33'), line(arc(24, 24, 17, 20, 160), 4.4), fill(poly([46, 25], [37, 26], [43, 35]), poly([2, 25], [11, 26], [5, 35])),
]);
add('cool', 'robot', 'Robot', 'machine tech toy bot', [
  fill(box(9, 13, 30, 24, 5), box(3, 20, 4, 10, 1.5), box(41, 20, 4, 10, 1.5), box(17, 39, 14, 5, 1.5), circle(24, 5.5, 3)), line('M24 13V7', 3),
  white(circle(18, 23, 4), circle(30, 23, 4)), cut('M18 31.5H30', 2.6),
]);
add('cool', 'alien', 'Alien', 'space ufo weird', [
  fill('M24 4C36 4 42 13 42 22C42 33 32 45 24 45C16 45 6 33 6 22C6 13 12 4 24 4Z'), white(place(ROUND, 16, 23, [6.5, 4], 35), place(ROUND, 32, 23, [6.5, 4], -35)), cut('M21 37H27', 2.2),
]);
add('cool', 'peace', 'Peace', 'sign love hippie', [line(circle(24, 24, 19)), line('M24 5V43M24 24L10.5 37.5M24 24L37.5 37.5')]);
add('cool', 'dice', 'Dice', 'game games play luck', [line(box(7, 7, 34, 34, 6)), fill(circle(16, 16, 3), circle(32, 16, 3), circle(24, 24, 3), circle(16, 32, 3), circle(32, 32, 3))]);
add('cool', 'trophy', 'Trophy', 'winner cup best prize first', [
  fill('M13 6H35V16C35 24 30 28 24 28C18 28 13 24 13 16Z', box(21.5, 27, 5, 9), box(14, 36, 20, 6, 2)), line(arc(13, 13, 6, 90, 270), 3), line(arc(35, 13, 6, 270, 90), 3),
]);
add('cool', 'ball', 'Ball', 'sport basketball play game', [line(circle(24, 24, 19)), line('M24 5V43M5 24H43', 3), line('M10.5 10.5Q21 24 10.5 37.5M37.5 10.5Q27 24 37.5 37.5', 3)]);

add('seasons', 'xmas-tree', 'Christmas tree', 'fir xmas advent winter', [
  fill(poly([24, 3], [34, 16], [29, 16], [38, 28], [32, 28], [42, 40], [6, 40], [16, 28], [10, 28], [19, 16], [14, 16]), box(21, 40, 6, 6)),
]);
add('seasons', 'snowman', 'Snowman', 'winter snow christmas cold', [
  line(circle(24, 15, 8)), line(circle(24, 34, 11.5)), fill(box(17, 2, 14, 6, 1), circle(21, 14, 1.7), circle(27, 14, 1.7), circle(24, 30, 1.8), circle(24, 37, 1.8)), line('M13 8.5H35', 3),
]);
add('seasons', 'bauble', 'Bauble', 'christmas ornament decoration xmas', [fill(circle(24, 28, 15), box(20, 8, 8, 6, 1)), line(circle(24, 6, 2.5), 2.4), cut('M10.5 25Q24 31 37.5 25', 2.6)]);
add('seasons', 'candy-cane', 'Candy cane', 'christmas sweet xmas peppermint', [line('M17 43V17C17 4 35 4 35 17V21', 8), cut('M12 39L22 34M12 30L22 25M12 21L22 16M20 7L25 14M32 7L28 14', 2.4)]);
add('seasons', 'pumpkin', 'Pumpkin', 'halloween autumn squash harvest', [
  fill(oval(24, 28, 19, 15)), line('M24 13Q24 7 29 5'), cut('M24 14.5V41.5', 2), cut('M14.5 17Q10 28 14.5 39M33.5 17Q38 28 33.5 39', 2),
]);
add('seasons', 'bat', 'Bat', 'halloween night spooky', [
  fill('M24 14L27 10L28 15C33 12 40 13 45 18C41 18 39 20 38 24C35 22 32 23 31 27C28 25 26 27 24 32C22 27 20 25 17 27C16 23 13 22 10 24C9 20 7 18 3 18C8 13 15 12 20 15L21 10Z'),
]);
add('seasons', 'easter-egg', 'Easter egg', 'easter spring painted', [
  fill('M24 4C32 4 39 17 39 28C39 38 32 45 24 45C16 45 9 38 9 28C9 17 16 4 24 4Z'), cut('M11 22L17.5 27L24 22L30.5 27L37 22', 2.6), cut('M10 34H38', 2.6),
]);
add('seasons', 'firework', 'Firework', 'new year party celebration sparkler', [line(rays(24, 22, 8, 6, 17), 3.4), fill(around(24, 22, 8, 21, (x, y) => circle(x, y, 1.8), -67.5)), line('M24 39V46', 3)]);
add('seasons', 'party-hat', 'Party hat', 'birthday party celebration', [fill(poly([24, 6], [39, 42], [9, 42]), circle(24, 6, 4)), cut('M18.5 20L31.5 27M14 31L36 41', 2.6)]);

add('lines', 'line-dots', 'Dotted line', 'dots divider separator', [fill(...Array.from({ length: 12 }, (_, i) => circle(4 + i * 8, 8, 2.2)))], [96, 16]);
add('lines', 'line-dashes', 'Dashed line', 'dashes divider separator', [['l', Array.from({ length: 6 }, (_, i) => `M${2 + i * 16} 8h12`).join(''), 4]], [96, 16]);
add('lines', 'line-double', 'Double line', 'two divider separator', [['l', 'M2 4.5H94M2 11.5H94', 3]], [96, 16]);
add('lines', 'line-wave', 'Wavy line', 'wave water divider', [line(`M3 8${Array.from({ length: 12 }, (_, i) => `q3.75 ${i % 2 ? 10 : -10} 7.5 0`).join('')}`, 3)], [96, 16]);
add('lines', 'line-zigzag', 'Zigzag line', 'zig zag divider', [line(`M3 12${Array.from({ length: 15 }, (_, i) => `L${9 + i * 6} ${i % 2 ? 12 : 4}`).join('')}`, 3)], [96, 16]);
add('lines', 'line-heart', 'Line with heart', 'love divider separator', [['l', 'M2 8H37M59 8H94', 3], fill(place(HEART, 48, 8.4, 7.5))], [96, 16]);
add('lines', 'line-star', 'Line with star', 'divider separator', [['l', 'M2 8H37M59 8H94', 3], fill(star(48, 8.6, 5, 8, 3.4))], [96, 16]);
add('lines', 'line-diamond', 'Line with diamond', 'divider separator', [['l', 'M2 8H38M58 8H94', 3], fill(poly([48, 1], [55, 8], [48, 15], [41, 8]))], [96, 16]);
add('lines', 'line-vine', 'Vine', 'leaves plant divider branch', [line('M3 8H93', 2.6), fill(...Array.from({ length: 7 }, (_, i) => place(LEAF, 10 + i * 12, 8, 9.5, i % 2 ? 42 : -42)))], [96, 16]);
add('lines', 'line-cut', 'Cut here', 'scissors cut coupon tear', [
  line(circle(6, 3.6, 2.6), 2), line(circle(6, 12.4, 2.6), 2), line('M8.5 5L21 11.5M8.5 11L21 4.5', 2), ['l', Array.from({ length: 7 }, (_, i) => `M${27 + i * 10} 8h6`).join(''), 2.6],
], [96, 16]);
add('lines', 'line-arrow', 'Long arrow', 'direction pointer this way', [['l', 'M2 8H84', 4], fill(poly([82, 1], [95, 8], [82, 15]))], [96, 16]);
