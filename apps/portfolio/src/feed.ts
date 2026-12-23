/** The synced part of the page: `public/feed/feed.json`, written by `tools/feed/refresh.mjs`. */
export interface Video {
  readonly id: string;
  readonly title: string;
  /** `2026-12-22` */
  readonly published: string;
}

export interface Repo {
  readonly name: string;
  readonly url: string;
  readonly description: string;
  readonly language: string;
  readonly stars: number;
  /** `2026-12` */
  readonly updated: string;
}

export interface Feed {
  readonly videos: readonly Video[];
  readonly github: {
    readonly repos: readonly Repo[];
    readonly count: number;
    readonly stars: number;
  };
}

export const videoUrl = (video: Video): string =>
  `https://www.youtube.com/watch?v=${video.id}`;
