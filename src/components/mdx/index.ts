import BarChart from './BarChart.astro';
import ConfusionMatrix from './ConfusionMatrix.astro';
import Diagram from './Diagram.astro';
import Embed from './Embed.astro';
import Figure from './Figure.astro';
import Gallery from './Gallery.astro';
import LineChart from './LineChart.astro';
import LinkPreview from './LinkPreview.astro';
import Math from './Math.astro';
import Metrics from './Metrics.astro';
import Note from './Note.astro';
import Todo from './Todo.astro';
import Videos from './Videos.astro';
import Video from './Video.astro';
import Pre from './Pre.astro';
import Table from './Table.astro';

/** Everything an .mdx file can use without importing it. */
export const blocks = { BarChart, ConfusionMatrix, Diagram, Embed, Figure, Gallery, LineChart, LinkPreview, Math, Metrics, Note, Todo, Video, Videos, table: Table, pre: Pre };
