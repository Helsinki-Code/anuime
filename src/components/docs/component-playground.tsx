"use client";

import { IconPlayerPlay, IconWand } from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";

import {
  anuimeCharacters,
  anuimeMotionLevels,
} from "../../../registry/items/lib/anuime-recipe/anuime-recipe";
import type {
  AnuimeCharacter,
  AnuimeMotionLevel,
} from "../../../registry/items/lib/anuime-recipe/anuime-recipe";
import {
  createSceneComponent,
  sceneCatalog,
  supportsCharacter,
} from "../../lib/anuime/scene-catalog";
import { createScene, createSection } from "../../lib/anuime/scenes";
import type { JsonValue, SceneDocumentV1 } from "../../lib/anuime/scenes";
import { ScenePreview } from "../studio/scene-preview";
import { Button, buttonVariants } from "../ui/button";

/** The Studio component id for a registry item, when the item can be placed in a scene. */
export function playgroundComponentId(itemName: string) {
  return Object.entries(sceneCatalog).find(
    ([, definition]) => definition.registryName === itemName,
  )?.[0];
}

/** A one-component scene, used for the playground and for "Open in Studio". */
export function playgroundScene(
  componentId: string,
  options: {
    character: AnuimeCharacter;
    lighting: "light" | "dark";
    motion: AnuimeMotionLevel;
    state?: string;
    props?: Record<string, JsonValue>;
  },
): SceneDocumentV1 {
  const scene = createScene(
    options.character,
    "playground",
    `${sceneCatalog[componentId]?.title ?? "Component"} playground`,
  );
  const node = createSceneComponent(componentId, "component");
  if (options.state) node.state = options.state;
  if (options.props) node.props = { ...node.props, ...options.props };
  return {
    ...scene,
    lighting: options.lighting,
    recipe: { ...scene.recipe, motionLevel: options.motion },
    sections: [createSection("section", [node])],
  };
}

export function studioLink(scene: SceneDocumentV1) {
  return "/studio#scene=" + encodeURIComponent(JSON.stringify(scene));
}

const motionCopy: Record<AnuimeMotionLevel, string> = {
  still: "Still: no movement, the final frame only.",
  calm: "Calm: one short pass, then rest.",
  expressive: "Expressive: the full character motion.",
};

export function ComponentPlayground({ itemName }: { itemName: string }) {
  const componentId = playgroundComponentId(itemName);
  const id = useId();
  const definition = componentId ? sceneCatalog[componentId] : undefined;
  const characters = componentId
    ? anuimeCharacters.filter((character) => supportsCharacter(componentId, character))
    : [];
  const [character, setCharacter] = useState<AnuimeCharacter>(characters[0] ?? "kira");
  const [lighting, setLighting] = useState<"light" | "dark">("dark");
  const [motion, setMotion] = useState<AnuimeMotionLevel>("expressive");
  const [state, setState] = useState(definition?.states[0] ?? "default");
  const [props, setProps] = useState<Record<string, JsonValue>>(() =>
    definition ? structuredClone(definition.defaultProps) : {},
  );
  const [replay, setReplay] = useState(0);
  const scene = useMemo(
    () =>
      componentId
        ? playgroundScene(componentId, { character, lighting, motion, state, props })
        : undefined,
    [componentId, character, lighting, motion, state, props],
  );
  if (!componentId || !definition || !scene) return null;
  const setProp = (name: string, value: JsonValue) =>
    setProps((current) => ({ ...current, [name]: value }));
  const fields = Object.entries(definition.props);

  return (
    <section className="component-playground" aria-labelledby={`${id}-title`}>
      <div className="component-playground-head">
        <h2 id={`${id}-title`} className="font-heading text-xl font-semibold tracking-tight">
          Playground
        </h2>
        <a href={studioLink(scene)} className={buttonVariants({ variant: "outline", size: "sm" })}>
          <IconWand data-icon="inline-start" />
          Open in Studio
        </a>
      </div>
      <div className="component-playground-grid">
        <form
          className="component-playground-controls"
          onSubmit={(event) => event.preventDefault()}
        >
          <fieldset>
            <legend>Character</legend>
            <div className="component-playground-segments">
              {characters.map((value) => (
                <label key={value} data-checked={value === character ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-character`}
                    value={value}
                    checked={value === character}
                    onChange={() => setCharacter(value)}
                  />
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </label>
              ))}
            </div>
            {characters.length === 1 && (
              <p className="component-playground-hint">
                This component belongs to one character system.
              </p>
            )}
          </fieldset>
          <fieldset>
            <legend>Lighting</legend>
            <div className="component-playground-segments">
              {(["dark", "light"] as const).map((value) => (
                <label key={value} data-checked={value === lighting ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-lighting`}
                    value={value}
                    checked={value === lighting}
                    onChange={() => setLighting(value)}
                  />
                  {value === "dark" ? "Night" : "Day"}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Motion</legend>
            <div className="component-playground-segments">
              {anuimeMotionLevels.map((value) => (
                <label key={value} data-checked={value === motion ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-motion`}
                    value={value}
                    checked={value === motion}
                    onChange={() => setMotion(value)}
                  />
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </label>
              ))}
            </div>
            <p className="component-playground-hint">{motionCopy[motion]}</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setReplay((value) => value + 1)}
            >
              <IconPlayerPlay data-icon="inline-start" />
              Replay motion
            </Button>
          </fieldset>
          {definition.states.length > 1 && (
            <label className="component-playground-field">
              <span>State</span>
              <select value={state} onChange={(event) => setState(event.target.value)}>
                {definition.states.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          )}
          {fields.map(([name, field]) => {
            const value = props[name];
            switch (field.type) {
              case "string":
                return (
                  <label key={name} className="component-playground-field">
                    <span>{field.label}</span>
                    <input
                      value={typeof value === "string" ? value : ""}
                      maxLength={field.maxLength}
                      onChange={(event) => setProp(name, event.target.value)}
                    />
                  </label>
                );
              case "number":
                return (
                  <label key={name} className="component-playground-field">
                    <span>{field.label}</span>
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      value={typeof value === "number" ? value : 0}
                      onChange={(event) => {
                        const next = event.target.valueAsNumber;
                        if (Number.isFinite(next)) setProp(name, next);
                      }}
                    />
                  </label>
                );
              case "boolean":
                return (
                  <label key={name} className="component-playground-check">
                    <input
                      type="checkbox"
                      checked={value === true}
                      onChange={(event) => setProp(name, event.target.checked)}
                    />
                    <span>{field.label}</span>
                  </label>
                );
              case "enum":
                return (
                  <label key={name} className="component-playground-field">
                    <span>{field.label}</span>
                    <select
                      value={typeof value === "string" ? value : (field.values[0] ?? "")}
                      onChange={(event) => setProp(name, event.target.value)}
                    >
                      {field.values.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              default:
                return null;
            }
          })}
        </form>
        <div
          key={replay}
          className="component-playground-stage"
          data-motion={motion}
          data-testid="component-playground-stage"
        >
          <ScenePreview scene={scene} />
        </div>
      </div>
    </section>
  );
}
