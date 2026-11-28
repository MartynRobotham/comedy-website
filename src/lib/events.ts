type SheetValue = string | number | boolean;

export type EventItem = {
	title: string;
	date: string;
	venue: string;
	location: string;
};

const SHEETS_API_URL = 'https://sheets.googleapis.com/v4/spreadsheets';

export type EventSheetConfig = {
	apiKey?: string;
	spreadsheetId?: string;
	range?: string;
};

export type YouTubeVideo = {
	title: string;
	tag: string;
	youtubeUrl: string;
};

function parseSheetDate(value: string): string | undefined {
	const isoDate = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
	const ukDate = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
	const match = isoDate ?? ukDate;
	if (!match) return undefined;

	const [, first, second, third] = match;
	const year = Number(isoDate ? first : third);
	const month = Number(second);
	const day = Number(isoDate ? third : first);
	const date = new Date(Date.UTC(year, month - 1, day));

	if (
		date.getUTCFullYear() !== year ||
		date.getUTCMonth() !== month - 1 ||
		date.getUTCDate() !== day
	) {
		return undefined;
	}

	return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function cell(row: SheetValue[], index: number | undefined): string {
	return index === undefined ? '' : String(row[index] ?? '').trim();
}

function safeUrl(value: string): string | undefined {
	if (!value) return undefined;

	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
	} catch {
		return undefined;
	}
}

async function getSheetValues(config: EventSheetConfig, defaultRange: string): Promise<SheetValue[][]> {
	const { apiKey, spreadsheetId, range = defaultRange } = config;
	if (!apiKey || !spreadsheetId || spreadsheetId === 'YOUR_SPREADSHEET_ID') return [];

	const requestRange = (rangeName: string) => {
		const url = new URL(
			`${SHEETS_API_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(rangeName)}`,
		);
		url.searchParams.set('key', apiKey);
		url.searchParams.set('valueRenderOption', 'FORMATTED_VALUE');
		return fetch(url);
	};

	let response = await requestRange(range);
	if (!response.ok && response.status === 400 && range.includes('!')) {
		const errorText = await response.clone().text();
		if (errorText.includes('Unable to parse range')) {
			response = await requestRange(range.slice(range.lastIndexOf('!') + 1));
		}
	}
	if (!response.ok) {
		throw new Error(`Google Sheets request failed (${response.status}): ${await response.text()}`);
	}

	const data = (await response.json()) as { values?: SheetValue[][] };
	return data.values ?? [];
}

function londonToday(): string {
	const parts = new Intl.DateTimeFormat('en-GB', {
		timeZone: 'Europe/London',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).formatToParts(new Date());
	const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
	return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Fetches and returns the next upcoming events from the configured public sheet. */
export async function getNextEvents(config: EventSheetConfig, limit = 3): Promise<EventItem[]> {
	const { apiKey, spreadsheetId, range = 'A:C' } = config;
	if (!apiKey || !spreadsheetId || spreadsheetId === 'YOUR_SPREADSHEET_ID') {
		console.warn('Google Sheets events are not configured; showing the empty events state.');
		return [];
	}

	const [headerRow = [], ...rows] = await getSheetValues({ ...config, range }, 'A:C');
	const headers = headerRow.map((value) => String(value).trim().toLowerCase());
	const column = (...names: string[]): number | undefined => {
		const index = headers.findIndex((header) => names.includes(header));
		return index < 0 ? undefined : index;
	};
	const dateIndex = column('date', 'event date');
	const titleIndex = column('event', 'title', 'event name');

	if (dateIndex === undefined || titleIndex === undefined) {
		throw new Error('The Events sheet needs “Date” and “Event” column headings.');
	}

	const venueIndex = column('venue');
	const locationIndex = column('location', 'town', 'city');
	const today = londonToday();

	return rows
		.map((row): EventItem | undefined => {
			const date = parseSheetDate(cell(row, dateIndex));
			const title = cell(row, titleIndex);
			if (!date || !title || date < today) return undefined;

			return {
				title,
				date,
				venue: cell(row, venueIndex),
				location: cell(row, locationIndex),
			};
		})
		.filter((event): event is EventItem => event !== undefined)
		.sort((a, b) => a.date.localeCompare(b.date))
		.slice(0, Math.max(0, limit));
}

/** Reads YouTube URL, Title, and Tag columns from the configured sheet range. */
export async function getYouTubeVideos(config: EventSheetConfig): Promise<YouTubeVideo[]> {
	if (!config.apiKey || !config.spreadsheetId || config.spreadsheetId === 'YOUR_SPREADSHEET_ID') {
		console.warn('Google Sheets YouTube videos are not configured; showing no videos.');
		return [];
	}

	const [headerRow = [], ...rows] = await getSheetValues(config, "'YT_URLS'!A:C");
	const headers = headerRow.map((value) => String(value).trim().toLowerCase());
	const urlIndex = headers.indexOf('url');
	const titleIndex = headers.indexOf('title');
	const tagIndex = headers.indexOf('tag');
	if (urlIndex < 0 || titleIndex < 0 || tagIndex < 0) {
		throw new Error('The YT_URLS sheet needs “URL”, “Title”, and “Tag” column headings.');
	}

	return rows.flatMap((row): YouTubeVideo[] => {
		const youtubeUrl = safeUrl(cell(row, urlIndex));
		if (!youtubeUrl || !/^(www\.)?(youtube\.com|youtu\.be)$/i.test(new URL(youtubeUrl).hostname)) return [];
		const title = cell(row, titleIndex);
		if (!title) return [];
		return [{ title, tag: cell(row, tagIndex), youtubeUrl }];
	});
}

export function formatEventDate(isoDate: string): string {
	const [year, month, day] = isoDate.split('-').map(Number);
	return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});
}
