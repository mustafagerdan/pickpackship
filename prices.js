// Shows the prices managed in the admin panel. If the panel cannot be reached, the page keeps the printed ones.
(function () {
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = local ? 'http://localhost:4400/public/prices' : 'https://pickpackship-admin.fly.dev/public/prices';

  fetch(API).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
    var byKey = {};
    var extra = [];
    data.items.forEach(function (s) { if (s.key) byKey[s.key] = s; else extra.push(s); });

    function format(price, decimals) {
      return '$' + price.toFixed(decimals || !Number.isInteger(price) ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function value(node) {
      // "key", "key*3+other", optionally followed by "/500" for a per-order figure.
      var total = 0;
      var parts = node.getAttribute('data-price').split('/');
      var terms = parts[0].split('+');
      for (var i = 0; i < terms.length; i++) {
        var term = terms[i].split('*');
        var item = byKey[term[0]];
        // Hidden or unpriced on the Services page: never leave an old number standing.
        if (!item || item.price === null) return 'On request';
        total += item.price * (term[1] || 1);
      }
      total = Math.round(total / (parts[1] || 1) * 100) / 100;
      if (!node.hasAttribute('data-decimals')) node.setAttribute('data-decimals', node.textContent.indexOf('.') > -1 ? '1' : '');
      return format(total, node.getAttribute('data-decimals'));
    }

    function element(tag, style, text) {
      var node = document.createElement(tag);
      node.style.cssText = style;
      if (text) node.textContent = text;
      return node;
    }

    // Services added in the panel have no printed spot; list them on the pricing page.
    function list(box) {
      // Replace the printed copy once with what the panel says now.
      if (box.hasAttribute('data-live')) return;
      box.setAttribute('data-live', '');
      box.textContent = '';
      if (!extra.length) return;
      var card = element('div', 'margin-top:28px;padding:clamp(22px,5vw,28px) clamp(20px,5vw,32px);border-radius:24px;background:#fff;border:1px solid var(--line)');
      card.appendChild(element('h4', 'font-size:19px;font-weight:600;letter-spacing:-0.02em;margin:0 0 8px', 'Additional services'));
      extra.forEach(function (s) {
        var row = element('div', 'display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-top:1px solid var(--line);font-size:15px');
        var label = element('span', '', s.name);
        if (s.unit) label.appendChild(element('span', 'color:var(--muted)', ' — ' + s.unit));
        row.appendChild(label);
        row.appendChild(element('strong', 'font-weight:600;white-space:nowrap', s.price === null ? 'On request' : format(s.price, '1')));
        card.appendChild(row);
      });
      box.appendChild(card);
    }

    // The page runtime re-creates its nodes, so apply again after every change.
    function apply() {
      document.querySelectorAll('[data-price]').forEach(function (node) {
        var next = value(node);
        if (next !== null && node.textContent !== next) node.textContent = next;
      });
      document.querySelectorAll('[data-extra-services]').forEach(list);
    }

    new MutationObserver(apply).observe(document, { childList: true, subtree: true, characterData: true });
    apply();
  }).catch(function () {});
})();
