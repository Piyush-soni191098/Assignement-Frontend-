import { makeStore } from "@/store/store";
import { fetchTasksPage } from "@/store/tasksSlice";
import { setFilterType, setSearch } from "@/store/uiSlice";
import { selectVisibleTasks } from "@/store/selectors";

// Mock global fetch used by the thunk.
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

describe("selectVisibleTasks", () => {
  it("filters by type and search together", async () => {
    const store = makeStore();
    await store.dispatch(fetchTasksPage({ page: 1 }));

    // No filters: both tasks visible.
    expect(selectVisibleTasks(store.getState())).toHaveLength(2);

    // Filter by type=image: only the cat photo task.
    store.dispatch(setFilterType("image"));
    let visible = selectVisibleTasks(store.getState());
    expect(visible).toHaveLength(1);
    expect(visible[0]!.id).toBe("t1");

    // Adding a search term that doesn't match the filtered set clears the list.
    store.dispatch(setSearch("interview"));
    visible = selectVisibleTasks(store.getState());
    expect(visible).toHaveLength(0);
  });
});
