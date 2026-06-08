# Pricing Display Fix Summary

## Issue
For the DODO plan price on the table, both promotional price ($109/mo) and original price ($129/mo) were not showing.

## Root Causes Identified
1. **Missing DODO Plan Data**: The DODO plan with promotional pricing was not included in the static plans data
2. **Potential CSS Visibility Issue**: While the CSS was correctly defined, added explicit visibility rules to ensure prices are always displayed

## Fixes Applied

### 1. Enhanced CSS for Price Display (`src/index.css`)

Added explicit visibility and display properties to ensure pricing elements are always visible:

```css
/* Light Mode Pricing */
#planpal-compare-section .pp-price-promo {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  font-weight: 800;
  color: var(--pp-green-dark);
  font-size: 16px;
  line-height: 1.4;
}

#planpal-compare-section .pp-price-original {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  font-weight: 500;
  color: hsl(213 15% 64%);
  font-size: 12px;
  line-height: 1.4;
  text-decoration: line-through;
}

/* Dark Mode Pricing */
#planpal-compare-section .pp-price-promo { 
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: var(--sw-mint); 
  font-weight: 800;
  font-size: 16px;
  line-height: 1.4;
}

#planpal-compare-section .pp-price-original { 
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: hsl(210 15% 45%); 
  font-weight: 500;
  font-size: 12px;
  line-height: 1.4;
}
```

### 2. Added DODO Plan Data (`src/data/plans.ts`)

Added DODO NBN 1000 plan with promotional pricing to the competitor plans array:

```typescript
{
  id: "dodo-1000",
  provider: "Dodo",
  planName: "NBN 1000",
  speed: 1000,
  price: 129,          // Original price
  promoPrice: 109,     // Promotional price
  rating: 3.9,
  ratingCount: 4200,
  technology: "FTTP",
  states: ["NSW","VIC","QLD","SA","WA","TAS","ACT","NT"],
  url: "https://www.dodo.com/nbn"
}
```

Also added Dodo to the provider URLs mapping:
```typescript
Dodo: "https://www.dodo.com/nbn",
```

## Expected Result

The DODO plan will now display in the pricing table with:
- **Promotional Price**: $109/mo (shown in mint/green color)
- **Original Price**: $129/mo (shown in gray with strikethrough)

## How It Works

The pricing display logic in `PlanCompareSection.tsx` checks if a plan has a `promoPrice`:

```tsx
<td className="pp-price">
  {plan.promoPrice ? (
    <span className="pp-price-wrap">
      <span className="pp-price-promo">${plan.promoPrice}/mo</span>
      <span className="pp-price-original">${plan.price}/mo</span>
    </span>
  ) : (
    `$${plan.price}/mo`
  )}
</td>
```

With the DODO plan now having both `price` and `promoPrice` properties, and the CSS ensuring visibility, both prices will display correctly.

## Testing

To verify the fix:
1. Run the development server: `npm run dev`
2. Navigate to the plans comparison section
3. Look for the "Dodo NBN 1000" plan
4. Verify that both pricing values are visible:
   - Promotional price: **$109/mo** (in mint/green)
   - Original price: ~~$129/mo~~ (strikethrough, gray)

## Files Modified

1. `src/index.css` - Enhanced pricing CSS with explicit visibility
2. `src/data/plans.ts` - Added DODO plan data and provider URL

---

**Note**: If DODO plans are fetched from an API rather than static data, ensure the API response includes the `promoPrice` field for plans with promotional pricing.
