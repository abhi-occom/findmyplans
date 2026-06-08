/**
 * Pricing Display Test Component
 * 
 * Use this component to test the pricing display independently.
 * Import it into your App.tsx temporarily to debug pricing issues.
 * 
 * Usage:
 * 1. Import: import PricingTest from './test/PricingTest';
 * 2. Add to render: <PricingTest />
 * 3. Check browser to see test pricing displays
 */

export default function PricingTest() {
  const testPlans = [
    {
      id: 'test-1',
      provider: 'Test Provider',
      planName: 'No Promo Plan',
      speed: 100,
      price: 79,
      promoPrice: undefined,
    },
    {
      id: 'test-2',
      provider: 'Test Provider',
      planName: 'With Promo Plan',
      speed: 500,
      price: 129,
      promoPrice: 109,
    },
    {
      id: 'test-3',
      provider: 'Dodo',
      planName: 'NBN 1000',
      speed: 1000,
      price: 129,
      promoPrice: 109,
    },
  ];

  return (
    <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '20px' }}>Pricing Display Test</h1>
      
      <div style={{ 
        background: 'hsl(214 38% 11% / 0.7)', 
        borderRadius: '20px',
        overflow: 'hidden',
        border: '1px solid hsl(210 30% 22%)'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'hsl(214 40% 9%)' }}>
              <th style={{ padding: '16px', textAlign: 'left', color: 'hsl(210 18% 62%)' }}>Provider</th>
              <th style={{ padding: '16px', textAlign: 'left', color: 'hsl(210 18% 62%)' }}>Plan</th>
              <th style={{ padding: '16px', textAlign: 'left', color: 'hsl(210 18% 62%)' }}>Speed</th>
              <th style={{ padding: '16px', textAlign: 'left', color: 'hsl(210 18% 62%)' }}>Price</th>
            </tr>
          </thead>
          <tbody>
            {testPlans.map(plan => (
              <tr key={plan.id} style={{ borderTop: '1px solid hsl(210 30% 16%)' }}>
                <td style={{ padding: '16px', color: 'hsl(195 25% 92%)' }}>
                  {plan.provider}
                </td>
                <td style={{ padding: '16px', color: 'hsl(195 25% 92%)' }}>
                  {plan.planName}
                </td>
                <td style={{ padding: '16px', color: 'hsl(195 25% 92%)' }}>
                  {plan.speed} Mbps
                </td>
                <td className="pp-price" style={{ padding: '16px' }}>
                  {plan.promoPrice ? (
                    <span className="pp-price-wrap">
                      <span className="pp-price-promo">${plan.promoPrice}/mo</span>
                      <span className="pp-price-original">${plan.price}/mo</span>
                    </span>
                  ) : (
                    <span style={{ color: 'hsl(195 25% 96%)', fontWeight: 800, fontSize: '16px' }}>
                      ${plan.price}/mo
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ 
        marginTop: '40px', 
        padding: '20px', 
        background: 'hsl(165 80% 50% / 0.08)',
        border: '1px solid hsl(165 80% 50% / 0.3)',
        borderRadius: '12px',
        color: 'hsl(165 80% 78%)',
        fontSize: '14px',
        lineHeight: '1.6'
      }}>
        <h3 style={{ marginTop: 0 }}>Test Plan Data Structure:</h3>
        <pre style={{ 
          background: 'hsl(214 40% 9%)', 
          padding: '12px', 
          borderRadius: '8px',
          overflow: 'auto',
          fontSize: '12px',
          color: 'hsl(195 25% 92%)'
        }}>
          {JSON.stringify(testPlans, null, 2)}
        </pre>
        
        <h3>Expected Display:</h3>
        <ul style={{ margin: '10px 0', paddingLeft: '20px' }}>
          <li><strong>Row 1 (No Promo):</strong> Only shows $79/mo in regular style</li>
          <li><strong>Row 2 (With Promo):</strong> Shows $109/mo in green + ~~$129/mo~~ strikethrough</li>
          <li><strong>Row 3 (DODO):</strong> Shows $109/mo in green + ~~$129/mo~~ strikethrough</li>
        </ul>

        <h3>Troubleshooting:</h3>
        <ul style={{ margin: '10px 0', paddingLeft: '20px' }}>
          <li>If prices don't show: Check that index.css is loaded</li>
          <li>If colors are wrong: Check CSS variables for dark mode</li>
          <li>If layout is broken: Check .pp-price-wrap flex styles</li>
        </ul>
      </div>

      <div style={{
        marginTop: '20px',
        padding: '16px',
        background: 'hsl(38 90% 55% / 0.1)',
        border: '1px solid hsl(38 80% 55% / 0.35)',
        borderRadius: '12px',
        color: 'hsl(38 90% 75%)',
        fontSize: '13px'
      }}>
        <strong>Note:</strong> This is a test component. Remove the import from App.tsx once testing is complete.
      </div>
    </div>
  );
}
