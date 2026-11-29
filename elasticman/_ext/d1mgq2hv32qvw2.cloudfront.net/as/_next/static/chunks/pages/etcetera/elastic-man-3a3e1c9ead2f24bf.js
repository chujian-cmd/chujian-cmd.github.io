(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[2026],{3680:(e,t,n)=>{"use strict";var i=n(99469);t.A=void 0;var a=i(n(60004)),s=i(n(38208)),r=a.default.createElement;t.A=function(e){return r(s.default,e)}},4767:()=>{},17820:e=>{"use strict";e.exports=JSON.parse('{"breakpoint_xs_max":"575.98px","breakpoint_sm":"576px","breakpoint_sm_max":"767.98px","breakpoint_md":"768px","breakpoint_md_max":"991.98px","breakpoint_lg":"992px","breakpoint_lg_max":"1199.98px","breakpoint_xl":"1200px","breakpoint_xl_max":"1399.98px","breakpoint_xxl":"1400px"}')},21696:e=>{"use strict";e.exports=JSON.parse('{"ADFUEL":{"aisSrc":"/_ext/i.cdn.turner.com/ads/adfuel/ais/3.1/as-ais.min.js","adFuelSrc":"/_ext/i.cdn.turner.com/ads/adfuel/adfuel-3.1.9.min.js","registrySrc":"/_ext/i.cdn.turner.com/ads/as/as_homepage.js"},"AUTH":{"cookieName":""},"CANONICALURL":"/","LAUNCH":{"src":"https://lightning.adultswim.com/launch/7be62238e4c3/cf1c83e86cec/launch-4e6b98645eb8.min.js","instrumentation_brand":"adult swim","instrumentation_market_region":"na","instrumentation_market":"us|united states","instrumentation_user_lang":"en_us|default"},"ONETRUST":{"brand":"adultswim","domId":"ebf65019-5047-4aa0-8f81-c2eb4dcb9536","cookiedomain":".adultswim.com","src":"https://cdn.cookielaw.org/scripttemplates/otSDKStub.js","enableTransitionCheck":true,"ackTermsEnforce":true,"withUCL":true,"compatTransition":[{"old":"pf","new":["pc"]}],"vendor":{"launch":{"src":"","ucStates":["performance"],"otUcStates":["pf"]},"optimizely":{"src":"","ucStates":["performance"],"otUcStates":["pf"]},"mux":{"src":"","ucStates":["performance"],"otUcStates":["pf"]}}},"OPENGRAPH":{"site_name":"Adult Swim","title":"Adult Swim","url":"/","image":"/_ext/i.cdn.turner.com/adultswim/big/img/2019/05/08/adult-swim.jpg"},"OPTIMIZELY":{"scriptURL":""},"TWITTER":{"card":"summary_large_image","site":"@adultswim"},"VIDEOPLAYER":{"analytics":{"bitmovin":{"key":""},"mux":{"muxName":"top_web","muxBrand":"adult_swim","muxEnvKey":"p8dn7fp1liosd47cq1r3sb455"},"conviva":{"id":"","name":"","touchstoneUrl":""}},"mediaAppId":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuZXR3b3JrIjoiaGJvIiwicHJvZHVjdCI6IndlYnNpdGUiLCJwbGF0Zm9ybSI6IndlYi10b3AyIiwiYXBwSWQiOiJoYm8td2Vic2l0ZS13ZWItdG9wMi10cmpka2kifQ.kJ5ZCaBxkYBVvhWfOcR535EuPMUaVwMieaw0C4u5_Lk","playerEnv":""},"DEFAULT_LANGUAGE":"en_US","RENDERENGINE":{"assets":{"name":"@warnermediacode/wme-theme-as","version":"1.50.4"},"themeModules":{"name":"@warnermediacode/wme-gep-modules-bundle","version":"0.0.632"}},"THEME":{"favicon":"../../img/favicon.ico","stylesheetURL":""},"DEFAULT_COUNTRY":"US","GEP_GQL_URL":"https://dev-gep-graphql.wme-digital.com/graphql","statusCode":500,"STATUSCODE":500,"ERROR":"Internal Server Error","MESSAGE":"query.exec is not a function","AWSWAF":{"challengeScriptUrl":"https://908946ad4aae.us-east-1.sdk.awswaf.com/908946ad4aae/fab7485e9e5e/challenge.js"}}')},25730:()=>{},29072:(e,t,n)=>{(window.__NEXT_P=window.__NEXT_P||[]).push(["/etcetera/elastic-man",function(){return n(31785)}])},31785:(e,t,n)=>{"use strict";n.r(t),n.d(t,{__N_SSP:()=>V,default:()=>H});var i=n(60072),a=n(60004);n(65698);var s=n(76316),r=n.n(s),o=n(56021),d=n.n(o),l=n(17820),c=n(21696),m=n(74974),p=n(96857),u=n.n(p),g=n(46987),h=n.n(g),w=n(67328),v=n.n(w),y=n(79060),b=n(33411),f=n(31486),x=n(80414),A=n(46321),E=n(49673),j=n(88380),S=n(3680),C=n(18202);let{analyticsLayer:T,dataLayer:k,segment:_,adobeLaunch:U}=y.analytics,{googleTagManagerScript:I,adFuelScript:L,adobeLaunchScript:N,userConsentScript:G,segmentScript:O}=y.scripts,{resolveDataType:M,resolveMappingValue:R}=y.utils,D=/(\[)\$.+?(\])/g;function B(){let e=document.querySelector(".modal.d-block");e&&e.classList.remove("d-block")}u().extend(h()),u().extend(v());var V=!0;class H extends a.Component{constructor(e){super(e),this.handleAnalyticsEvent=(e,t,n={})=>{if("u"<typeof document)return void console.log(`eventName: ${e} failed. Document not ready to send events.`);let i=["complete","interactive"],a=()=>{-1!==i.indexOf(document.readyState)?(console.log(`eventName: ${e}`,t,n),T.analyticsEvent(e,t,n)):window.addEventListener("load",()=>{console.log(`eventName: ${e}`,t,n),T.analyticsEvent(e,t,n)})};this.state.analyticsInitialized?a():window.addEventListener("gepAnalyticsLayerInit",()=>{a()})},this.state={isUserAuth:!1,analyticsInitialized:!1,emailIntegInitialized:!1,gateValidUser:[]}}resolveMapping(e,t,n){try{let{dataByMapping:i}=this.props,a=R(i,e,t,n);return M(a,t)}catch(t){console.error(`Datasource mapping failed!
expression: ${e}`,t),console.error("Invalid Datasourse Mapping")}}ccpaOnClick(e){e.preventDefault()}async componentDidMount(){if(!this.props.error){let e=(0,y.checkAuthStatus)("TBD"),t=[{name:"Header",version:"2.77.5",package:"@warnermediacode/wme-component-header"},{name:"Code",version:"2.13.4",package:"@warnermediacode/wme-component-code"},{name:"Footer",version:"2.24.3",package:"@warnermediacode/wme-component-footer"}],n=[],i={siteConfig:{ADFUEL:{aisSrc:"/_ext/i.cdn.turner.com/ads/adfuel/ais/3.1/as-ais.min.js",adFuelSrc:"/_ext/i.cdn.turner.com/ads/adfuel/adfuel-3.1.9.min.js",registrySrc:"/_ext/i.cdn.turner.com/ads/as/as_homepage.js"},AUTH:{cookieName:""},CANONICALURL:"/",LAUNCH:{src:"https://lightning.adultswim.com/launch/7be62238e4c3/cf1c83e86cec/launch-4e6b98645eb8.min.js",instrumentation_brand:"adult swim",instrumentation_market_region:"na",instrumentation_market:"us|united states",instrumentation_user_lang:"en_us|default"},ONETRUST:{brand:"adultswim",domId:"ebf65019-5047-4aa0-8f81-c2eb4dcb9536",cookiedomain:".adultswim.com",src:"https://cdn.cookielaw.org/scripttemplates/otSDKStub.js",enableTransitionCheck:!0,ackTermsEnforce:!0,withUCL:!0,compatTransition:[{old:"pf",new:["pc"]}],vendor:{launch:{src:"",ucStates:["performance"],otUcStates:["pf"]},optimizely:{src:"",ucStates:["performance"],otUcStates:["pf"]},mux:{src:"",ucStates:["performance"],otUcStates:["pf"]}}},OPENGRAPH:{site_name:"Adult Swim",title:"Adult Swim",url:"/",image:"/_ext/i.cdn.turner.com/adultswim/big/img/2019/05/08/adult-swim.jpg"},OPTIMIZELY:{scriptURL:""},TWITTER:{card:"summary_large_image",site:"@adultswim"},VIDEOPLAYER:{analytics:{bitmovin:{key:""},mux:{muxName:"top_web",muxBrand:"adult_swim",muxEnvKey:"p8dn7fp1liosd47cq1r3sb455"},conviva:{id:"",name:"",touchstoneUrl:""}},mediaAppId:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuZXR3b3JrIjoiaGJvIiwicHJvZHVjdCI6IndlYnNpdGUiLCJwbGF0Zm9ybSI6IndlYi10b3AyIiwiYXBwSWQiOiJoYm8td2Vic2l0ZS13ZWItdG9wMi10cmpka2kifQ.kJ5ZCaBxkYBVvhWfOcR535EuPMUaVwMieaw0C4u5_Lk",playerEnv:""},DEFAULT_LANGUAGE:"en_US",RENDERENGINE:{assets:{name:"@warnermediacode/wme-theme-as",version:"1.50.4"},themeModules:{name:"@warnermediacode/wme-gep-modules-bundle",version:"0.0.632"}},THEME:{favicon:"../../img/favicon.ico",stylesheetURL:""},DEFAULT_COUNTRY:"US",GEP_GQL_URL:"https://dev-gep-graphql.wme-digital.com/graphql",statusCode:500,STATUSCODE:500,ERROR:"Internal Server Error",MESSAGE:"query.exec is not a function",AWSWAF:{challengeScriptUrl:"https://908946ad4aae.us-east-1.sdk.awswaf.com/908946ad4aae/fab7485e9e5e/challenge.js"}},env:"prod"};c?.ONETRUST?.withUCL&&n.push({name:"userConsent",load:()=>G(i)}),c?.hasOwnProperty("GOOGLETAGMANAGER")&&n.push({name:"googleTagManager",load:()=>I(i)}),c?.hasOwnProperty("SEGMENT")&&y.scripts.push({name:"segment",load:()=>O(i)}),c?.hasOwnProperty("LAUNCH")&&n.push({name:"launch",load:()=>N(i)}),c?.hasOwnProperty("ADFUEL")&&0!==t.length&&Array.from(t).find(e=>"advertisement"===e.name.toLowerCase())&&n.push({name:"adFuel",load:()=>L(i)});let a=[];void 0!==c?.GOOGLETAGMANAGER&&a.push(k),void 0!==c?.LAUNCH&&a.push(U),void 0!==c?.SEGMENT&&a.push(_),this.props.analyticsConfig.frameworks=a;let s=async()=>{n.forEach(e=>{e.load()}),await T.init(this.props.analyticsConfig),this.setState({analyticsInitialized:!0})};"complete"===document.readyState?s():window.addEventListener("load",s),window.addEventListener("gepLoginStateChanged",e=>{this.setState({isUserAuth:e.detail.loggedIn});let t={DCUI_loginSuccess:"user_login",DCUI_registerSuccess:"user_registered"},n=e.detail?.type,i=t.hasOwnProperty(n)?t[n]:"identify";this.handleAnalyticsEvent(i,{user:e.detail})}),this.setState({isUserAuth:e})}}gateValidUserToggle(e){this.setState(t=>({gateValidUser:t.gateValidUser.includes(e)?t.gateValidUser:[...t.gateValidUser,e]}))}cloneTemplateChild(e,t){let n=(Object.entries(e.props).filter(e=>e[0].includes("template-"))||[]).reduce((e,n)=>{let i=n[0].replace("template-",""),a=n[1].value.replace(D,t);return{...e,[i]:this.resolveMapping(a,n[1].type)}},{});return a.cloneElement(e,{...e.props,...n,children:this.updateTemplateChildren(e.props.children,t),id:`${e.props.id}-${t}`,key:`${e.props.id}-${t}`})}updateTemplateChildren(e,t){let n=a.Children.map(e,e=>this.cloneTemplateChild(e,t));return n?.length===1?n[0]:n}renderTemplateItems(e,t){return Object.entries(t.props).filter(e=>e[0].includes("template-")),e?.map((e,n)=>this.cloneTemplateChild(t,n))||null}render(){let{state:{analyticsInitialized:e,isUserAuth:t},props:{analyticsData:n,canonicalURL:s,error:o,isPublished:c,userCountry:p,userLanguage:u,pageCountry:g,pageLocale:h,pageLanguage:w,siteConfig:v}}=this;return(0,i.jsxs)(a.Fragment,{children:[(0,i.jsxs)(r(),{children:[(0,i.jsx)("meta",{charSet:"utf-8"}),(0,i.jsx)("meta",{name:"viewport",content:"width=device-width, initial-scale=1, minimum-scale=1, shrink-to-fit=no"}),(0,i.jsx)("title",{children:"Adult Swim - Etcetera - Elastic Man"}),(0,i.jsx)("meta",{property:"og:title",content:"Adult Swim - Etcetera - Elastic Man"}),(0,i.jsx)("meta",{name:"twitter:title",content:"Adult Swim - Etcetera - Elastic Man"}),(0,i.jsx)("meta",{property:"og:type",content:"website"}),(0,i.jsx)("meta",{property:"og:image",content:"/_ext/i.cdn.turner.com/adultswim/big/img/2019/05/08/adult-swim.jpg"}),(0,i.jsx)("meta",{property:"og:image:width",content:"421"}),(0,i.jsx)("meta",{property:"og:image:height",content:"316"}),(0,i.jsx)("meta",{property:"og:image:alt",content:"Adult Swim logo"}),(0,i.jsx)("meta",{name:"twitter:image",content:"/_ext/i.cdn.turner.com/adultswim/big/img/2019/05/08/adult-swim.jpg"}),(0,i.jsx)("meta",{name:"twitter:image:alt",content:"Adult Swim logo"}),(0,i.jsx)("meta",{name:"description",content:"just random stuff - play - Elastic Man"}),(0,i.jsx)("meta",{property:"og:description",content:"just random stuff - play - Elastic Man"}),(0,i.jsx)("meta",{name:"twitter:description",content:"just random stuff - play - Elastic Man"}),(0,i.jsx)("meta",{property:"og:url",content:s}),(0,i.jsx)("meta",{name:"robots",content:"max-image-preview:large"}),(0,i.jsx)("link",{rel:"canonical",href:s}),(0,i.jsx)("meta",{property:"og:site_name",content:"Adult Swim"}),(0,i.jsx)("meta",{name:"twitter:card",content:"summary_large_image"}),(0,i.jsx)("meta",{name:"twitter:site",content:"@adultswim"}),(0,i.jsx)("link",{rel:"icon",type:"image/x-icon",href:"/favicon.ico"})]}),(0,i.jsx)(d(),{type:"application/ld+json",strategy:"beforeInteractive",dangerouslySetInnerHTML:{__html:JSON.stringify({"@context":"https://schema.org","@type":"WebSite",name:"Adult Swim",url:"/"})}}),(0,i.jsx)(d(),{id:"gep-uc-dedup",type:"text/javascript",strategy:"beforeInteractive",children:`
            (function() {
              try {
                var cookieName = 'OptanonConsent';
                var allCookies = document.cookie.split('; ').filter(function(c) {
                  return c.indexOf(cookieName + '=') === 0;
                });

                if (allCookies.length > 1) {
                  var hostname = window.location.hostname;
                  var expireStr = 'Thu, 01 Jan 1970 00:00:00 GMT';

                  document.cookie = cookieName + '=; expires=' + expireStr + '; path=/; domain=' + hostname;
                  document.cookie = cookieName + '=; expires=' + expireStr + '; path=/';

                  var parts = hostname.split('.');
                  for (var i = 1; i < parts.length - 1; i++) {
                    var sub = '.' + parts.slice(i).join('.');
                    var remaining = document.cookie.split('; ').filter(function(c) {
                      return c.indexOf(cookieName + '=') === 0;
                    });
                    if (remaining.length > 1) {
                      document.cookie = cookieName + '=; expires=' + expireStr + '; path=/; domain=' + sub;
                    }
                  }

                  var afterClean = document.cookie.split('; ').filter(function(c) {
                    return c.indexOf(cookieName + '=') === 0;
                  });
                  if (afterClean.length > 1) {
                    document.cookie = cookieName + '=; expires=' + expireStr + '; path=/; domain=' + hostname;
                  }
                }
              } catch (e) {}
            })();
          `}),(0,i.jsx)(d(),{id:"gep-uc-init",type:"text/javascript",strategy:"beforeInteractive",children:`
            window.GEP_UC = window.GEP_UC || {};
            window.GEP_UC.config = {"brand":"adultswim","domId":"ebf65019-5047-4aa0-8f81-c2eb4dcb9536","cookiedomain":".adultswim.com","src":"https://cdn.cookielaw.org/scripttemplates/otSDKStub.js","enableTransitionCheck":true,"ackTermsEnforce":true,"withUCL":true,"compatTransition":[{"old":"pf","new":["pc"]}],"vendor":{"launch":{"src":"","ucStates":["performance"],"otUcStates":["pf"]},"optimizely":{"src":"","ucStates":["performance"],"otUcStates":["pf"]},"mux":{"src":"","ucStates":["performance"],"otUcStates":["pf"]}}};
          `}),(0,i.jsx)(d(),{src:"/user-consents.js",type:"text/javascript",strategy:"beforeInteractive"}),(0,i.jsx)(d(),{id:"uc-loaded",type:"text/javascript",strategy:"beforeInteractive",children:`
            let otLoaded = false;
            let originalGroups;

            window.addEventListener('OneTrustGroupsUpdated', () => {
              if (!otLoaded) {
                if (window.OneTrust) {
                  window.dispatchEvent(new Event('uc.ot.load'));
                  otLoaded = true;
                } else {
                  let tries = 0;
                  var otInterval = setInterval(() => {
                    tries += 1;
                    if (!otLoaded && window.OneTrust) {
                      window.dispatchEvent(new Event('uc.ot.load'));
                      otLoaded = true;
                      clearInterval(otInterval);
                    }
                    if (tries > 50) {
                      clearInterval(otInterval);
                    }
                  }, 100);
                }
              }

            });
            `}),(0,i.jsx)(d(),{src:"/js/ccpa/geo-fallback.js",type:"text/javascript"}),(0,i.jsx)(d(),{id:"user-consent-script",dangerouslySetInnerHTML:{__html:'window.WBD = window.WBD || {}; window.WBD.UserGeo = window.WBD.UserGeo || {}; window.WBD.UserGeo.appId = "";'}}),(0,i.jsx)(d(),{src:"/js/ccpa/user-consent.min.js",type:"text/javascript",strategy:"beforeInteractive",onLoad:()=>{window.dispatchEvent(new Event("uc.load"))},onError:()=>{window.dispatchEvent(new Event("uc.error"))}}),(0,i.jsx)(d(),{id:"gep-build-meta-script",type:"text/javascript",dangerouslySetInnerHTML:{__html:`window.BUILD_META = window.BUILD_META || {}; window.BUILD_META = {"pageRevision":"4324","themeVersion":"1.50.4","siteConfigVersion":"99","bundle":{"assets":{"name":"@warnermediacode/wme-theme-as","version":"1.50.4"},"themeModules":{"name":"@warnermediacode/wme-gep-modules-bundle","version":"0.0.632"}}};
          window.CICD_METADATA = {"sprint":"26.4.2","gitTag":"rc-26.4.2","hotfix":"0","branch":"main","timestamp":"1793290092000"} || {};`}}),(0,i.jsx)(d(),{id:"aws-waf-challenge-script",src:v.AWSWAF.challengeScriptUrl,strategy:"afterInteractive"}),(0,i.jsx)(d(),{src:"/js/ccpa/ltp-consent.js",type:"text/javascript",strategy:"afterInteractive"}),(0,i.jsx)(m.ThemeProvider,{theme:l,children:(0,i.jsx)(b.default,{pageCountry:g,pageLocale:h,pageLanguage:w,userCountry:p,userLanguage:u,siteConfig:v,children:(0,i.jsxs)(f.A,{id:"page138",onAnalytics:e?this.handleAnalyticsEvent:void 0,isUserAuth:t,pageType:"content",instrumentation_brand:"adult swim",instrumentation_market_region:"na",instrumentation_market:"us|united states",analyticsData:n,title:M("Adult Swim - Etcetera - Elastic Man","string"),category:M("Other","string"),analyticsTitle:M("Adult Swim - Etcetera - Elastic Man","string"),inverseTheme:M("false","boolean"),backgroundType:M("none","string"),color:M("primary","string"),gradient:M("none","string"),code:M("","string"),classes:M("","string"),contentFeedMapping:M("","object"),children:[o&&!c&&(0,i.jsx)("div",{className:"modal d-block bg-dark bg-opacity-50",children:(0,i.jsx)("div",{className:"modal-dialog modal-lg my-5",children:(0,i.jsxs)("div",{className:"modal-content border-0",children:[(0,i.jsxs)("div",{className:"modal-header border-0 justify-content-between",children:[(0,i.jsxs)("h3",{className:"modal-title m-0",children:["Status Code: ",o.statusCode]}),(0,i.jsx)("button",{type:"button",className:"btn-close",onClick:B,children:(0,i.jsx)("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 16 16",fill:"white",width:"1em",height:"1em",children:(0,i.jsx)("path",{d:"M.293.293a1 1 0 011.414 0L8 6.586 14.293.293a1 1 0 111.414 1.414L9.414 8l6.293 6.293a1 1 0 01-1.414 1.414L8 9.414l-6.293 6.293a1 1 0 01-1.414-1.414L6.586 8 .293 1.707a1 1 0 010-1.414z"})})})]}),(0,i.jsxs)("div",{className:"modal-body text-center p-0",children:[(0,i.jsx)("h4",{children:"Error Details"}),(0,i.jsx)("p",{className:"bg-dark text-white m-3 p-3",children:o.message})]})]})})}),(0,i.jsx)(x.A,{id:"page138-band8088",onAnalytics:this.handleAnalyticsEvent,bandName:M("Header","string"),fullWidth:M("true","boolean"),fullViewportHeight:M("false","boolean"),animationType:M("none","string"),border:M("none","string"),inverseTheme:M("false","boolean"),backgroundType:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),classes:M("","string"),conditionValue:M("","string"),conditionMatch:M("","string"),conditionOperator:M("valueExists","string"),conditionAction:M("none","string"),hidden:M("false","boolean"),isCollapsed:!(0,y.isValidGeo)(u,[])||!(0,y.isValidGeo)(p,[]),children:(0,i.jsx)(A.A,{type:"1cols",children:(0,i.jsx)(E.A,{id:"page-band-column0",columnClasses:M("","string"),width:M("0","string"),order:M("1","string"),marginTB:M("unset","string"),marginLR:M("unset","string"),paddingTB:M("unset","string"),paddingLR:M("unset","string"),animationType:M("none","string"),border:M("none","string"),lgColSize:M("12","string"),backgroundType:M("none","string"),bgGradientColorA:M("none","string"),bgGradientColorB:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),verticalAlign:M("top","string"),horizontalAlign:M("left","string"),children:(0,i.jsx)(j.A,{onAnalytics:this.handleAnalyticsEvent,isUserAuth:this.state.isUserAuth,userCountry:this.state.userCountry,pageLanguage:this.state.userLanguage,bandName:"Header",id:"page138-band8088-Header8089",data:this.resolveMapping("[%DS117.data.globalContent.value, $key=AS_HEADER%]","object"),positionInBand:0})})})}),(0,i.jsx)(x.A,{id:"page138-band8096",onAnalytics:this.handleAnalyticsEvent,bandName:M("Main Content","string"),fullWidth:M("true","boolean"),fullViewportHeight:M("false","boolean"),animationType:M("none","string"),border:M("none","string"),inverseTheme:M("false","boolean"),backgroundType:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),classes:M("","string"),conditionValue:M("","string"),conditionMatch:M("","string"),conditionOperator:M("valueExists","string"),conditionAction:M("none","string"),hidden:M("false","boolean"),isCollapsed:!(0,y.isValidGeo)(u,[])||!(0,y.isValidGeo)(p,[]),children:(0,i.jsx)(A.A,{type:"1cols",children:(0,i.jsx)(E.A,{id:"page-band-column0",columnClasses:M("","string"),width:M("0","string"),order:M("1","string"),marginTB:M("unset","string"),marginLR:M("unset","string"),paddingTB:M("unset","string"),paddingLR:M("unset","string"),animationType:M("none","string"),border:M("none","string"),lgColSize:M("12","string"),backgroundType:M("none","string"),bgGradientColorA:M("none","string"),bgGradientColorB:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),verticalAlign:M("top","string"),horizontalAlign:M("left","string"),children:(0,i.jsx)(S.A,{onAnalytics:this.handleAnalyticsEvent,isUserAuth:this.state.isUserAuth,userCountry:this.state.userCountry,pageLanguage:this.state.userLanguage,bandName:"Main Content",id:"page138-band8096-Code8097",positionInBand:0,code:M(`<div class="etc-game-wrapper">
                            <iframe src="https://d21u3ic0kp9e91.cloudfront.net/elasticman/0/index.html"></iframe>
                        </div>`,"string")})})})}),(0,i.jsx)(x.A,{id:"page138-band8104",onAnalytics:this.handleAnalyticsEvent,bandName:M("Footer","string"),fullWidth:M("true","boolean"),fullViewportHeight:M("false","boolean"),animationType:M("none","string"),border:M("none","string"),inverseTheme:M("false","boolean"),backgroundType:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),classes:M("","string"),conditionValue:M("","string"),conditionMatch:M("","string"),conditionOperator:M("valueExists","string"),conditionAction:M("none","string"),hidden:M("false","boolean"),isCollapsed:!(0,y.isValidGeo)(u,[])||!(0,y.isValidGeo)(p,[]),children:(0,i.jsx)(A.A,{type:"1cols",children:(0,i.jsxs)(E.A,{id:"page-band-column0",columnClasses:M("","string"),width:M("0","string"),order:M("1","string"),marginTB:M("unset","string"),marginLR:M("unset","string"),paddingTB:M("unset","string"),paddingLR:M("unset","string"),animationType:M("none","string"),border:M("none","string"),lgColSize:M("12","string"),backgroundType:M("none","string"),bgGradientColorA:M("none","string"),bgGradientColorB:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),verticalAlign:M("middle","string"),horizontalAlign:M("center","string"),children:[(0,i.jsx)(S.A,{onAnalytics:this.handleAnalyticsEvent,isUserAuth:this.state.isUserAuth,userCountry:this.state.userCountry,pageLanguage:this.state.userLanguage,bandName:"Footer",id:"page138-band8104-Code8105",positionInBand:0,code:M("<br/><br/><br/><br/>","string")}),(0,i.jsx)(C.A,{onAnalytics:this.handleAnalyticsEvent,isUserAuth:this.state.isUserAuth,userCountry:this.state.userCountry,pageLanguage:this.state.userLanguage,bandName:"Footer",id:"page138-band8104-Footer8106",positionInBand:1,data:this.resolveMapping("[%DS117.data.globalContent.value, $key=AS_FOOTER%]","object")})]})})}),(0,i.jsx)(x.A,{id:"page138-band8113",onAnalytics:this.handleAnalyticsEvent,bandName:M("Code","string"),fullWidth:M("false","boolean"),fullViewportHeight:M("false","boolean"),animationType:M("none","string"),border:M("none","string"),inverseTheme:M("false","boolean"),backgroundType:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),classes:M("","string"),conditionValue:M("","string"),conditionMatch:M("","string"),conditionOperator:M("valueExists","string"),conditionAction:M("none","string"),hidden:M("false","boolean"),isCollapsed:!(0,y.isValidGeo)(u,[])||!(0,y.isValidGeo)(p,[]),children:(0,i.jsx)(A.A,{type:"1cols",children:(0,i.jsx)(E.A,{id:"page-band-column0",columnClasses:M("","string"),width:M("0","string"),order:M("1","string"),marginTB:M("unset","string"),marginLR:M("unset","string"),paddingTB:M("unset","string"),paddingLR:M("unset","string"),animationType:M("none","string"),border:M("none","string"),lgColSize:M("12","string"),backgroundType:M("none","string"),bgGradientColorA:M("none","string"),bgGradientColorB:M("none","string"),color:M("none","string"),gradient:M("none","string"),code:M("","string"),verticalAlign:M("top","string"),horizontalAlign:M("left","string"),children:(0,i.jsx)(S.A,{onAnalytics:this.handleAnalyticsEvent,isUserAuth:this.state.isUserAuth,userCountry:this.state.userCountry,pageLanguage:this.state.userLanguage,bandName:"Code",id:"page138-band8113-Code8114",positionInBand:0,code:M(`<style>
                        /* Base styles */
                         .adult-swim-livestream {
                             position: relative;
                        }
                         .adult-swim-livestream > .btn {
                             position: absolute;
                             left: 35%;
                             top:135px;
                             transform: translate(-25%, -20%);
                             z-index: 5;
                            height:auto;
                            .btn-icon-section {
                               height:auto !important;
                            }
                         @media (min-width:998px) and (max-width:1200px) {
                            top:85px !important
                          }
                        @media (min-width:1200px) and (max-width:1400px) {
                            top:115px !important
                          }
                        }
                         
                        /* Styles for screens 991px or less */
                         @media (max-width: 991px) {
                             .adult-swim-livestream .content-grid {
                                 display: none;
                            }
                             .adult-swim-livestream .content-tray {
                                 display: block;
                            }
                             .adult-swim-livestream .hero-container.variant-a {
                                 width: 100%;
                                /* Adjusted for mobile breakpoint and less */
                            }
                             .adult-swim-livestream > .btn {
                                 position: relative;
                                 top: 28.125vw;
                                 left: auto;
                                 transform: translateY(50%);
                                 z-index: 5;
                            }
                             .adult-swim-livestream .player__container {
                                 position: relative;
                                 width: 100vw!important;
                                 left: 50%;
                                 transform: translateX(-50%);
                            }
                        }
                        /* Styles for screens larger than 991px (desktop and above) */
                         @media (min-width: 992px) {
                             .adult-swim-livestream .content-grid {
                                 display: block;
                            }
                             .adult-swim-livestream .content-tray {
                                 display: none;
                            }
                             .adultswim-homepage-content{
                                 padding-top:70px !important
                            }
                        }
                        /* Apply the width adjustment only for tablet view (768px to 991px) */
                         @media (min-width: 768px) and (max-width: 991px) {
                             .adult-swim-livestream .hero-container.variant-a {
                                 width: 80%;
                            }
                            
                           /* Content Tray Arrows */
                        .adult-swim-livestream .card-tray .content-tray-button-group .btn-link {
                            top: 22% !important;
                        }
                        }
                        @media (max-width: 768px) {
                        /* Content Tray Arrows */
                        .adult-swim-livestream .card-tray .content-tray-button-group .btn-link {
                            top: 11% !important;
                          }
                        }
                         
                         </style>
                         
                        <h1 class="visually-hidden">Adult Swim</h1>`,"string")})})})})]})})})]})}}},38208:(e,t,n)=>{"use strict";var i=n(99469);Object.defineProperty(t,"__esModule",{value:!0}),t.default=void 0;var a=i(n(60004)),s=i(n(35695)),r=a.default.createElement;t.default=function(e){var t=e.id,n=e.className,i=e.code;return r("div",{id:void 0===t?"":t,className:(0,s.default)("rich-text",void 0===n?"":n),dangerouslySetInnerHTML:{__html:void 0===i?"":i}})}},60384:()=>{}},e=>{e.O(0,[6593,6175,4513,8434,572,1353,4833,8380,636,8792],()=>e(e.s=29072)),_N_E=e.O()}]);