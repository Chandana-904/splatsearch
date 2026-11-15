import { i as __toESM } from "../_runtime.mjs";
import { _ as preloadLivingRoom, f as exampleSlug, i as EXAMPLES } from "./semanticScenes-BIwrZcDJ.mjs";
import { q as require_react, x as require_jsx_runtime, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { C as Cpu, D as ArrowUp, T as Box, c as Search, g as Languages, r as Upload, w as Camera } from "../_libs/lucide-react.mjs";
import { a as ThemeToggle, b as poseBridge, k as useStudio, o as Viewport } from "./ThemeToggle--klbRdhl.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-ClnAd6w8.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FAQS = [
	{
		q: "Which files can I open?",
		a: "Photos, a 3D Gaussian PLY, an antimatter .splat, or a JSON manifest. The viewer bakes a language field on import so you can search it."
	},
	{
		q: "Do I need a CUDA worker?",
		a: "No. Example scenes and imported splats search in the browser. Training a new scene from photos uses the optional worker URL in the library."
	},
	{
		q: "Where do my photos go?",
		a: "They stay in this browser until you send a train job. A worker URL you set is the only place those photos are uploaded."
	},
	{
		q: "Can I run the worker myself?",
		a: "Yes. Point the library’s Worker URL at a machine you control. If it is offline, the app says so and keeps the browser rasterizer."
	},
	{
		q: "What does search actually match?",
		a: "A language feature on each Gaussian. Hits keep their colour with a lime rim, everything else dims, and the camera frames the match."
	}
];
function Landing() {
	const boot = useStudio((s) => s.boot);
	const scroller = (0, import_react.useRef)(null);
	const [openFaq, setOpenFaq] = (0, import_react.useState)(0);
	const count = useStudio((s) => s.count);
	const sceneName = useStudio((s) => s.sceneName);
	const roomReady = count > 0 && sceneName.startsWith("Living Room");
	const counts = EXAMPLES.map((ex) => ({
		...ex,
		count: gaussianCount(ex)
	}));
	(0, import_react.useEffect)(() => {
		boot();
		poseBridge.heroOrbit = true;
		preloadLivingRoom(false);
		useStudio.getState().loadExample("living-room-semantic");
		return () => {
			poseBridge.heroOrbit = false;
			poseBridge.setAuto(false);
		};
	}, [boot]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: scroller,
		className: "h-full overflow-y-auto bg-bg text-fg",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-3 z-30 px-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl items-center gap-3 rounded-full border border-border bg-surface/80 px-3 py-1.5 shadow-lg backdrop-blur",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex items-center gap-2 px-2 text-sm font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {}), "SplatSearch"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							className: "ml-4 hidden items-center gap-4 text-sm text-muted md:flex",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#scenes",
									className: "hover:text-fg",
									children: "Explore scenes"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#features",
									className: "hover:text-fg",
									children: "Features"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#how",
									className: "hover:text-fg",
									children: "How it works"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#faq",
									className: "hover:text-fg",
									children: "FAQ"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ml-auto flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThemeToggle, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/app",
								className: "inline-flex h-10 items-center rounded-full bg-lime px-4 text-sm font-medium text-lime-ink",
								children: "Open App"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative mx-3 mt-4 h-[70vh] min-h-96 overflow-hidden rounded-2xl bg-[#050608]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Viewport, { chrome: false }),
					!roomReady && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 z-[1] bg-[#050608]" }),
					roomReady && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/70 via-black/10 to-black/25" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pointer-events-none relative z-10 flex h-full flex-col justify-end p-6 md:p-14",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium tracking-wide text-sky uppercase",
								children: "SplatSearch"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "mt-3 max-w-3xl text-4xl font-bold tracking-tight text-sky md:text-6xl",
								children: "Search inside 3D scenes with plain language"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-4 max-w-xl text-sm text-white/80 md:text-base",
								children: "Type a phrase. Matching Gaussians keep their colour with a lime rim, the rest dims, and the camera frames the hit."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pointer-events-auto mt-6 flex flex-wrap gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/app",
									className: "inline-flex h-11 items-center rounded-full bg-lime px-5 text-sm font-medium text-lime-ink",
									children: "Try Now"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/app",
									search: { intent: "import" },
									className: "inline-flex h-11 items-center rounded-full border border-white/40 px-5 text-sm font-medium text-white",
									children: "Upload photos / PLY"
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "scenes",
				className: "mx-auto max-w-6xl px-4 py-16",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-semibold tracking-tight",
						children: "Example scenes"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: "Open a language field that is already baked."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5",
						children: counts.map((scene) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "overflow-hidden rounded-2xl border border-border bg-surface shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Thumb, { id: scene.id }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold",
										children: scene.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-muted",
										children: scene.blurb
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "tabular mt-3 text-xs text-muted",
										children: [scene.count.toLocaleString(), " Gaussians"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/app",
										search: { example: exampleSlug(scene.id) },
										className: "mt-3 inline-flex h-10 items-center rounded-full bg-lime px-4 text-sm font-medium text-lime-ink",
										children: "Open"
									})
								]
							})]
						}, scene.id))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "features",
				className: "mx-auto grid max-w-6xl gap-6 px-4 pb-16 md:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-5" }),
							title: "Natural-language search",
							body: "Ask for a sofa, a red mug, or a chair that is not red."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Languages, { className: "size-5" }),
							title: "Language field / heatmaps",
							body: "RGB, depth, opacity, heat, segments, and a split view."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cpu, { className: "size-5" }),
							title: "Train from photos via CUDA worker",
							body: "Set a worker URL. If it is offline, the app says so."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-5" }),
							title: "Import PLY / .splat",
							body: "Drop a capture. The browser bakes the language field."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "size-5" }),
							title: "Camera controls",
							body: "Yaw, pitch, distance, field of view, orbit, and fly."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium tracking-wide text-lime uppercase",
							children: "Preview"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "mt-2 text-xl font-semibold",
							children: "One scene, several ways to look"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "The viewer stays dark so the splats read. Search sits on a white pill."
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-6 flex flex-wrap gap-2",
						children: [
							"Web viewer",
							"Language search",
							"Splat import"
						].map((chip) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded-full border border-border bg-surface-2 px-3 py-1 text-xs",
							children: chip
						}, chip))
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "how",
				className: "mx-auto max-w-6xl px-4 pb-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-2xl font-semibold tracking-tight",
					children: "How it works"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "mt-6 grid gap-4 md:grid-cols-3",
					children: [
						["Upload", "Bring photos, a PLY, or a .splat. Or start from an example scene."],
						["Train / bake language", "The browser bakes a language field. A CUDA worker trains photos when you connect one."],
						["Search", "Type a phrase. The hit is boxed and the camera goes there."]
					].map(([title, body], i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-2xl border border-border bg-surface p-5 shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "tabular text-xs text-lime",
								children: ["0", i + 1]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "mt-2 text-base font-semibold",
								children: title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm text-muted",
								children: body
							})
						]
					}, title))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "faq",
				className: "mx-auto max-w-3xl px-4 pb-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-2xl font-semibold tracking-tight",
					children: "FAQ"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 flex flex-col gap-2",
					children: FAQS.map((item, i) => {
						const open = openFaq === i;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-border bg-surface",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-12 w-full items-center justify-between px-4 text-left text-sm font-medium",
								"aria-expanded": open,
								onClick: () => setOpenFaq(open ? -1 : i),
								children: [item.q, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted",
									children: open ? "–" : "+"
								})]
							}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "px-4 pb-4 text-sm text-muted",
								children: item.a
							})]
						}, item.q);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-border",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm md:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: "SplatSearch"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-muted",
							children: "Search a Gaussian scene the way you search the web."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: "Scenes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-2 flex flex-col gap-1 text-muted",
							children: EXAMPLES.map((ex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/app",
								search: { example: exampleSlug(ex.id) },
								className: "hover:text-fg",
								children: ex.name
							}) }, ex.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: "Product"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "mt-2 flex flex-col gap-1 text-muted",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#features",
									className: "hover:text-fg",
									children: "Features"
								}) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#how",
									className: "hover:text-fg",
									children: "How it works"
								}) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/app",
									className: "hover:text-fg",
									children: "Open the studio"
								}) })
							]
						})] })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": "Back to top",
				className: "fixed right-4 bottom-4 z-30 grid size-11 place-items-center rounded-full bg-lime text-lime-ink shadow-lg",
				onClick: () => scroller.current?.scrollTo({
					top: 0,
					behavior: "smooth"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "size-5" })
			})
		]
	});
}
function gaussianCount(ex) {
	return ex.count ?? 0;
}
function Feature({ icon, title, body }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "rounded-2xl border border-border bg-surface p-4 shadow-sm",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-lime",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mt-2 text-sm font-semibold",
				children: title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: body
			})
		]
	});
}
function Thumb({ id }) {
	const [photoFailed, setPhotoFailed] = (0, import_react.useState)(false);
	const src = id === "living-room-semantic" ? "/examples/living-room/thumb.jpg" : id === "lego-kitchen-semantic" ? "/examples/lego-kitchen/thumb.jpg" : id === "kitchen-counter-semantic" ? "/examples/kitchen-counter/thumb.jpg" : id === "bonsai-room-semantic" ? "/examples/bonsai-room/thumb.jpg" : id === "desk-semantic" ? "/examples/desk/thumb.jpg" : "";
	if (src && !photoFailed) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative h-36 bg-stage",
		"aria-hidden": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src,
			alt: "",
			className: "h-full w-full object-cover",
			onError: () => setPhotoFailed(true)
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative h-36 bg-gradient-to-br from-stone-200 to-teal-100",
		"aria-hidden": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, { className: "absolute right-3 bottom-3 size-8 text-fg/30" })
	});
}
function Mark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "relative size-7 shrink-0",
		"aria-hidden": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-1 left-0 size-2 rounded-full bg-lime" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-0 left-2 size-3 rounded-full bg-lime" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute top-3 left-3 size-2 rounded-full bg-lime" })
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landing, {});
}
//#endregion
export { Home as component };
