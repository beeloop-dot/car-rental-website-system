var STAR = '<svg class="star{c}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 18l-6.4 3.6L7 14.5 1.7 9.5l7.2-.9z"/></svg>';
var USER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';

var reviews = [
  { n: "Maria Santos", r: 5, t: "The car was clean and ready on pickup day. Smooth rental from start to finish.", d: "2 days ago" },
  { n: "Jon Reyes", r: 4, t: "Good service overall. Pickup took a few extra minutes but the rate was fair.", d: "2 days ago" },
  { n: "Alex Tan", r: 5, t: "Smooth booking and a well-maintained car. Will rent again.", d: "2 days ago" },
  { n: "Grace Lim", r: 4, t: "Easy to book and the price matched what was shown.", d: "2 days ago" },
  { n: "Paolo Cruz", r: 5, t: "Fast pickup and the car ran perfectly. Highly recommended.", d: "3 days ago" },
  { n: "Dina Flores", r: 2, t: "Waited a long time at pickup and the car interior looked worn out.", d: "3 days ago" },
  { n: "Carlo Mendoza", r: 5, t: "Great service from start to finish. The car was spotless too.", d: "3 days ago" },
  { n: "Angela Ramos", r: 5, t: "The car was ready earlier than expected and very comfortable for our family trip.", d: "4 days ago" },
  { n: "Miguel Garcia", r: 4, t: "Comfortable car. Pickup was a little early which was nice.", d: "4 days ago" },
  { n: "Sofia Bautista", r: 4, t: "Nice car and a hassle-free rental. The website could be a bit faster.", d: "4 days ago" },
  { n: "Rico Dizon", r: 3, t: "The car was okay. Pickup took longer than expected.", d: "5 days ago" },
  { n: "Jasmine Uy", r: 4, t: "Good rental, just a short wait at the counter.", d: "5 days ago" },
  { n: "Kenneth Co", r: 4, t: "Clean car and a smooth process. Would rent again.", d: "5 days ago" },
  { n: "Bea Navarro", r: 5, t: "Easy booking and the staff gave helpful route tips around the city. Five stars.", d: "5 days ago" },
  { n: "Noel Aquino", r: 5, t: "The car handled very well on long drives and the AC was great. Thank you!", d: "1 week ago" },
  { n: "Trisha Villanueva", r: 3, t: "Average experience. The staff was fine but the car was a bit noisy.", d: "1 week ago" },
  { n: "Mark Castillo", r: 5, t: "Professional staff and a fair price. Will use again.", d: "1 week ago" },
  { n: "Liza Soriano", r: 5, t: "Best rental I've had in the city. Clean car and on time.", d: "1 week ago" },
  { n: "Ian Pascual", r: 5, t: "The staff was polite and patient with my questions. Excellent.", d: "1 week ago" },
  { n: "Chloe Domingo", r: 3, t: "Got the car in the end but waited a while for it to be prepared.", d: "1 week ago" },
  { n: "Ramon Lopez", r: 2, t: "The car had less fuel than promised and the final bill was higher than expected.", d: "2 weeks ago" },
  { n: "Patricia Go", r: 5, t: "The car was clean and ready on pickup day. Felt confident driving it the whole trip.", d: "2 weeks ago" },
  { n: "Joel Torres", r: 1, t: "My booking was cancelled twice before a car was finally available.", d: "2 weeks ago" },
  { n: "Nina Ocampo", r: 5, t: "Smooth pickup and return, and very friendly staff. Will book again.", d: "2 weeks ago" },
  { n: "Leo Salazar", r: 4, t: "Fair price and friendly staff. Small delay at pickup.", d: "2 weeks ago" },
  { n: "Hannah Perez", r: 5, t: "Quick check-in and a car in great condition. Highly recommended.", d: "2 weeks ago" },
  { n: "Dennis Cabrera", r: 4, t: "Reliable service. Only wish the return process was a bit quicker.", d: "2 weeks ago" },
  { n: "Joy Mercado", r: 5, t: "Great service from start to finish. The car was spotless inside and out.", d: "3 weeks ago" },
  { n: "Vince Rivera", r: 4, t: "Good service overall. Paperwork took a few extra minutes but the rate was fair.", d: "3 weeks ago" },
  { n: "Ella Chua", r: 5, t: "The car was ready earlier than expected and the ride was very comfortable.", d: "3 weeks ago" },
  { n: "Arnel Gomez", r: 4, t: "Easy to book online and the total matched the quote.", d: "3 weeks ago" },
  { n: "Kimberly Sy", r: 5, t: "Easy booking and flexible pickup options. Five stars.", d: "3 weeks ago" },
  { n: "Rey Valdez", r: 3, t: "Decent for the price, nothing special.", d: "3 weeks ago" },
  { n: "Camille Aguilar", r: 5, t: "The car felt very safe even in heavy traffic and on the highway. Thank you!", d: "3 weeks ago" },
  { n: "Jerome Padilla", r: 4, t: "Comfortable car. Returning it early was no problem, which was nice.", d: "1 month ago" },
  { n: "Monica Lee", r: 5, t: "Professional service and a fair price. Will use again.", d: "1 month ago" },
  { n: "Bryan Delos Santos", r: 5, t: "Best car rental experience in the city. Clean and on time.", d: "1 month ago" },
  { n: "Ivy Tolentino", r: 5, t: "The staff walked me through the car's features and were very helpful. Excellent.", d: "1 month ago" },
  { n: "Gino Alvarez", r: 4, t: "Nice car and a smooth rental. The app could be a bit faster.", d: "1 month ago" },
  { n: "Rhea Manalo", r: 3, t: "The car was okay. The return process took longer than expected.", d: "1 month ago" },
  { n: "Tom Evans", r: 4, t: "Good rental, just a short wait for the keys.", d: "2 months ago" },
  { n: "Yuki Sato", r: 5, t: "The car was clean and ready on pickup day. Felt safe the whole trip.", d: "2 months ago" },
  { n: "Sarah Kim", r: 5, t: "Smooth rental and very friendly staff. Will book again.", d: "2 months ago" },
  { n: "Daniel Reyes", r: 4, t: "Clean interior and a smooth trip. Would rent again.", d: "2 months ago" },
  { n: "Faith Ong", r: 5, t: "Fast pickup and a car in great shape. Highly recommended.", d: "2 months ago" },
  { n: "Patrick Cruz", r: 5, t: "Great service from start to finish. The car was clean too.", d: "2 months ago" },
  { n: "Lyn Javier", r: 4, t: "Fair price and friendly staff. Small delay at pickup.", d: "2 months ago" },
  { n: "Eric Santiago", r: 5, t: "The car was ready earlier than expected and very comfortable.", d: "3 months ago" },
  { n: "Mae Fernandez", r: 5, t: "Easy booking and clear rental terms. Five stars.", d: "3 months ago" },
  { n: "Zed Morales", r: 5, t: "Felt very safe on the road and the car was in top condition. Thank you!", d: "3 months ago" }
];
var chosen = 0;
var filter = 0; // 0 = all
var PAGE = 5;
var visible = PAGE;

function stars(n) {
  var s = '';
  for (var i = 1; i <= 5; i++) s += STAR.replace('{c}', i <= Math.round(n) ? ' on' : '');
  return s;
}
function esc(s) {
  var d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function render() {
  // Average and count come straight from the reviews list
  var cnt = reviews.length;
  var sum = reviews.reduce(function (t, v) { return t + v.r; }, 0);
  var avg = cnt ? sum / cnt : 0;
  document.getElementById('avg').textContent = cnt ? avg.toFixed(1) : '0.0';
  document.getElementById('avgStars').innerHTML = stars(avg);
  document.getElementById('count').textContent = cnt + (cnt === 1 ? ' rating' : ' ratings');

  var h = '';
  var shown = reviews.filter(function (v) { return !filter || v.r === filter; });
  if (!shown.length) h = '<p class="empty">No reviews with this rating yet.</p>';
  var total = shown.length;
  shown.slice(0, visible).forEach(function (v) {
    h += '<article class="review"><div class="head">' +
         '<div class="avatar">' + USER + '</div>' +
         '<span class="name">' + esc(v.n) + '</span>' +
         '<span class="stars" aria-label="' + v.r + ' out of 5">' + stars(v.r) + '</span>' +
         '<span class="date">' + esc(v.d) + '</span></div>' +
         '<p class="body">' + esc(v.t) + '</p></article>';
  });
  document.getElementById('list').innerHTML = h;
  var more = document.getElementById('more');
  more.hidden = total <= visible;
  more.textContent = 'Show more (' + (total - visible) + ' left)';
}

var chips = document.getElementById('chips');
function drawChips() {
  var labels = [[0, 'All'], [5, '5 stars'], [4, '4 stars'], [3, '3 stars'], [2, '2 stars'], [1, '1 star']];
  chips.innerHTML = labels.map(function (l) {
    return '<button type="button" class="chip" data-f="' + l[0] + '" aria-pressed="' + (l[0] === filter) + '">' + l[1] + '</button>';
  }).join('');
}
chips.addEventListener('click', function (e) {
  var b = e.target.closest('.chip');
  if (!b) return;
  filter = +b.dataset.f;
  visible = PAGE;
  drawChips();
  render();
});

document.getElementById('more').addEventListener('click', function () {
  visible += PAGE;
  render();
});

var pick = document.getElementById('pick');
function drawPick() {
  var h = '';
  for (var i = 1; i <= 5; i++) {
    h += '<button type="button" role="radio" aria-checked="' + (i === chosen) + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '" data-v="' + i + '">' +
         STAR.replace('{c}', i <= chosen ? ' on' : '') + '</button>';
  }
  pick.innerHTML = h;
}
pick.addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  chosen = +b.dataset.v;
  drawPick();
});

document.getElementById('form').addEventListener('submit', function (e) {
  e.preventDefault();
  var n = document.getElementById('name').value.trim();
  var t = document.getElementById('text').value.trim();
  var err = document.getElementById('err');
  if (!chosen) { err.textContent = 'Choose a star rating.'; return; }
  if (!n) { err.textContent = 'Enter your name.'; return; }
  if (!t) { err.textContent = 'Write a short review.'; return; }
  err.textContent = '';
  visible = Math.max(visible, PAGE);
  reviews.unshift({ n: n, r: chosen, t: t, d: 'Just now' });
  document.getElementById('name').value = '';
  document.getElementById('text').value = '';
  chosen = 0;
  drawPick();
  render();
});

drawPick();
drawChips();
render();