import { useEffect, useState } from "react";

/**
 * Development only: open any page with ?debug to see why the layout looks the way it does
 * (window size, which screen-size rules match, whether the sidebar's CSS rules exist).
 */
export function LayoutDebug() {
  const [info, setInfo] = useState<Record<string, string>>({});

  useEffect(() => {
    function measure() {
      const display = (selector: string) => {
        const element = document.querySelector(selector);
        return element ? getComputedStyle(element).display : "not in page";
      };
      let rules = 0;
      let mdFlex = false;
      let mdHidden = false;
      let sheets = 0;
      for (const sheet of Array.from(document.styleSheets)) {
        sheets += 1;
        try {
          const walk = (list: CSSRuleList) => {
            for (const rule of Array.from(list)) {
              rules += 1;
              if (rule instanceof CSSStyleRule) {
                if (rule.selectorText === ".md\\:flex") mdFlex = true;
                if (rule.selectorText === ".md\\:hidden") mdHidden = true;
              }
              if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules);
            }
          };
          walk(sheet.cssRules);
        } catch {
          // Stylesheets from other origins (extensions) cannot be read.
        }
      }
      setInfo({
        "window width (CSS px)": String(window.innerWidth),
        "page width": String(document.documentElement.scrollWidth),
        "scrolled sideways": String(window.scrollX),
        zoom: String(window.devicePixelRatio),
        "min-width 768 matches": String(window.matchMedia("(min-width: 768px)").matches),
        "min-width 1024 matches": String(window.matchMedia("(min-width: 1024px)").matches),
        "sidebar display": display("aside"),
        "tab bar display": display("nav.fixed"),
        "stylesheets / rules": `${sheets} / ${rules}`,
        "rule .md:flex exists": String(mdFlex),
        "rule .md:hidden exists": String(mdHidden),
        browser: navigator.userAgent,
      });
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div className="fixed right-2 top-2 z-[100] max-w-[28rem] rounded border-2 border-ink-900 bg-white p-3 font-mono text-xs text-ink-900">
      <p className="mb-2 font-sans text-sm font-medium">Layout check (send a screenshot of this box)</p>
      <table>
        <tbody>
          {Object.entries(info).map(([key, value]) => (
            <tr key={key} className="align-top">
              <td className="pr-3 text-ink-600">{key}</td>
              <td className="break-all">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
