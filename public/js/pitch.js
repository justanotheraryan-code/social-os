function toast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function recalcROI() {
  const outlets = Number(document.getElementById('rngOutlets').value);
  const tablesPerDay = Number(document.getElementById('rngTables').value);
  const extraDrinksPerTable = Number(document.getElementById('rngLift').value) / 100;
  const savedGuestsPerDay = Number(document.getElementById('rngSavedGuests').value);

  document.getElementById('valOutlets').textContent = `${outlets} outlets`;
  document.getElementById('valTables').textContent = `${tablesPerDay} tables/day`;
  document.getElementById('valLift').textContent = `+${extraDrinksPerTable.toFixed(2)} drinks/table`;
  document.getElementById('valSavedGuests').textContent = `${savedGuestsPerDay} guests/day`;

  const avgDrinkPrice = 590;
  const avgGuestSpend = 1150;
  const days = 355;

  const barRevCr = (outlets * tablesPerDay * extraDrinksPerTable * avgDrinkPrice * days) / 1e7;
  const waitRevCr = (outlets * savedGuestsPerDay * avgGuestSpend * days) / 1e7;
  const feesSavedCr = (outlets * 35000 * 12) / 1e7; // SaaS + payment + aggregator shift
  const totalCr = barRevCr + waitRevCr + feesSavedCr;

  document.getElementById('outBarRev').textContent = `₹${barRevCr.toFixed(1)} Cr`;
  document.getElementById('outWaitRev').textContent = `₹${waitRevCr.toFixed(1)} Cr`;
  document.getElementById('outFeesSaved').textContent = `₹${feesSavedCr.toFixed(1)} Cr`;
  document.getElementById('outTotalImpact').textContent = `₹${totalCr.toFixed(1)} Cr`;
}

['rngOutlets', 'rngTables', 'rngLift', 'rngSavedGuests'].forEach((id) => {
  document.getElementById(id)?.addEventListener('input', recalcROI);
});
recalcROI();

// Live rush-hour simulation trigger for pitch meetings
document.getElementById('pitchSimOrderBtn')?.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableId: 'T-24',
        items: [
          { menuId: 'banarasi-vodka', qty: 2, variant: 'House Vodka' },
          { menuId: 'grenade-whisky-soda', qty: 1, variant: 'Single Can' }
        ]
      })
    });
    if (!res.ok) throw new Error('Failed to simulate order');
    toast('Live Round fired from Table T-24! Open /ops to see it auto-batched at the Bar KDS.');
  } catch (err) {
    toast(`Error: ${err.message}`);
  }
});
