import { Pagination } from '@utakata-ui/react';

export default function PaginationExample() {
  return (
    <Pagination.Root aria-label="Search result pages">
      <Pagination.List>
        <Pagination.Item>
          <Pagination.Previous disabled>Previous</Pagination.Previous>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#page-1" isCurrent>
            1
          </Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#page-2">2</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#page-3">3</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Ellipsis label="More pages" />
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#page-10">10</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Next href="#page-2">Next</Pagination.Next>
        </Pagination.Item>
      </Pagination.List>
    </Pagination.Root>
  );
}
