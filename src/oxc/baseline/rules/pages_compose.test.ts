import { RuleTester } from 'oxlint/plugins-dev'

import { pagesComposeRule } from './pages_compose.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })

tester.run('baseline/pages-compose', pagesComposeRule, {
  valid: [
    'export default function Home({ posts }: Props) { return <Layout><PostList posts={posts} /></Layout> }',
    'const Home = ({ posts }: Props) => <PostList posts={posts} />\nexport default Home',
    'const Home = memo(function () { return <PostList /> })\nexport default Home',
    "const TITLE = 'Posts'\nexport default function Home() { return <h1>{TITLE}</h1> }",
    'type Props = { posts: Post[] }\nexport default function Home(props: Props) { return <PostList {...props} /> }',
  ],
  invalid: [
    {
      code: 'export default function Home() { const [open, setOpen] = useState(false); return <Dialog open={open} /> }',
      errors: [{ messageId: 'hook', data: { name: 'useState' } }],
    },
    {
      code: 'export default function Home() { React.useEffect(() => {}); return null }',
      errors: [{ messageId: 'hook', data: { name: 'useEffect' } }],
    },
    {
      code: 'function Row() { return <tr /> }\nexport default function Home() { return <Row /> }',
      errors: [{ messageId: 'declaration', data: { name: 'Row' } }],
    },
    {
      code: 'export const Row = () => <tr />\nexport default function Home() { return <Row /> }',
      errors: [{ messageId: 'declaration', data: { name: 'Row' } }],
    },
    {
      code: 'const Row = memo(() => <tr />)\nexport default function Home() { return <Row /> }',
      errors: [{ messageId: 'declaration', data: { name: 'Row' } }],
    },
    {
      code: 'class Store {}\nexport default function Home() { return null }',
      errors: [{ messageId: 'declaration', data: { name: 'Store' } }],
    },
  ],
})
