import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { TaskList } from "@/components/TaskList";

const mockPage = {
  page: 1,
  pageSize: 20,
  total: 2,
  items: [
    {
      id: "t1",
      title: "Cat photo",
      type: "image",
      status: "todo",
      assignee: null,
      annotationCount: 0,
      updatedAt: 1000,
      meta: {},
    },
    {
      id: "t2",
      title: "Interview audio",
      type: "audio",
      status: "done",
      assignee: null,
      annotationCount: 2,
      updatedAt: 2000,
      meta: {},
    },
  ],
};

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => mockPage,
  }) as unknown as typeof fetch;
});

test("filtering by type updates the visible rows", async () => {
  const store = makeStore();
  await store.dispatch(
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require("@/store/tasksSlice").fetchTasksPage({ page: 1 })
  );

  render(
    <Provider store={store}>
      <TaskList />
    </Provider>
  );

  await waitFor(() => {
    expect(screen.getByText("Cat photo")).toBeInTheDocument();
    expect(screen.getByText("Interview audio")).toBeInTheDocument();
  });

  const typeSelect = screen.getAllByRole("combobox")[0]!;
  await userEvent.selectOptions(typeSelect, "image");

  expect(screen.getByText("Cat photo")).toBeInTheDocument();
  expect(screen.queryByText("Interview audio")).not.toBeInTheDocument();
});
