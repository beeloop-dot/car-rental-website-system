$(function () {

  /* ========== Featured cars ========== */
  // Four featured cars (same names as on the Vehicles page)
  var featured = [
    { name: "Toyota Vios", category: "Sedan", price: 1800 },
    { name: "Mitsubishi Xpander", category: "MPV", price: 2800 },
    { name: "Toyota Fortuner", category: "SUV", price: 4500 },
    { name: "Toyota HiAce Grandia", category: "Family van", price: 4800 }
  ];

  // Use a photo added on the Vehicles page, or the file in the images folder
  function photoFor(name) {
    try {
      var saved = localStorage.getItem("carPhoto:" + name);
      if (saved) { return saved; }
    } catch (e) {}
    return "images/" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".jpg";
  }

  // Only runs if the page has a #featured container
  if ($("#featured").length) {
    $.each(featured, function (i, c) {
      var card = $('<article class="car"></article>').html(
        '<div class="photo"><img src="' + photoFor(c.name) + '" alt="' + c.name + '"></div>' +
        '<div class="info">' +
          '<h2>' + c.name + '</h2>' +
          '<p class="specs">' + c.category + '</p>' +
          '<p class="price">\u20B1' + c.price.toLocaleString("en-PH") + '</p>' +
          '<a class="btn" href="vehicles.html">View</a>' +
        '</div>'
      );
      card.find(".photo img").on("error", function () { $(this).remove(); });
      $("#featured").append(card);
    });
  }

});